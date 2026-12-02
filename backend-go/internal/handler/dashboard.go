package handler

import (
	"database/sql"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"

	"cake-shop-backend/internal/helper"
)

type DashboardHandler struct {
	DB *sql.DB
}

func (h *DashboardHandler) Index(w http.ResponseWriter, r *http.Request) {
	from, to, spanDays, err := resolveRange(r)
	if err != nil {
		helper.Error(w, "Invalid date range", map[string]string{"from": err.Error()}, http.StatusUnprocessableEntity)
		return
	}

	source := strings.TrimSpace(r.URL.Query().Get("source"))
	if source != "" && source != "website" && source != "manual" {
		helper.Error(w, "Invalid source filter", map[string]string{"source": "source must be one of: website, manual"}, http.StatusUnprocessableEntity)
		return
	}

	totalProducts, _ := countTable(h.DB, "products")
	totalCustomers, _ := countQuery(h.DB, "SELECT COUNT(*) FROM users WHERE role = 'user'")

	window := h.windowStats(from, to, source)
	totalOrders := window.Cnt
	completedOrders := window.CompletedCnt
	totalRevenue := window.Revenue
	avgOrderValue := 0
	if completedOrders > 0 {
		avgOrderValue = int(math.Round(float64(totalRevenue) / float64(completedOrders)))
	}

	prevEnd := time.Now().AddDate(0, 0, -1).Format("2006-01-02")
	prevStart := time.Now().AddDate(0, 0, -spanDays).Format("2006-01-02")
	prevWindow := h.windowStats(prevStart, prevEnd, source)

	todayOrders, todayRevenue := h.dayStats("CURDATE()", source)
	_, yesterdayRevenue := h.dayStats("DATE_SUB(CURDATE(), INTERVAL 1 DAY)", source)

	statusBreakdown := h.breakdown("status", []string{"pending", "process", "delivery", "completed", "cancelled"}, from, to, source)
	paymentBreakdown := h.breakdown("payment_method", []string{"cod", "transfer", "qris"}, from, to, source)
	sourceBreakdown := h.breakdown("source", []string{"website", "manual"}, from, to, source)
	salesTrend := h.salesTrend(from, to, spanDays, source)
	topProducts := h.topProducts(from, to, source)
	topCustomers := h.topCustomers(from, to, source)
	recentOrders := h.recentOrders(from, to, source)
	actionQueue := h.actionQueue(from, to, source)

	helper.Success(w, "Dashboard data retrieved successfully", map[string]interface{}{
		"summary": map[string]interface{}{
			"from":                     from,
			"to":                       to,
			"span_days":                spanDays,
			"source":                   source,
			"total_products":           totalProducts,
			"total_customers":          totalCustomers,
			"total_orders":             totalOrders,
			"total_revenue":            totalRevenue,
			"avg_order_value":          avgOrderValue,
			"revenue_change_pct":       changePercent(totalRevenue, prevWindow.Revenue),
			"orders_change_pct":        changePercent(totalOrders, prevWindow.Cnt),
			"today_orders":             todayOrders,
			"today_revenue":            todayRevenue,
			"today_revenue_change_pct": changePercent(todayRevenue, yesterdayRevenue),
		},
		"status_breakdown":         statusBreakdown,
		"payment_method_breakdown": paymentBreakdown,
		"source_breakdown":         sourceBreakdown,
		"sales_trend":              salesTrend,
		"top_products":             topProducts,
		"top_customers":            topCustomers,
		"recent_orders":            recentOrders,
		"action_queue":             actionQueue,
	})
}

type windowResult struct {
	Cnt          int
	Revenue      int
	CompletedCnt int
}

func (h *DashboardHandler) windowStats(from, to, source string) windowResult {
	var w windowResult
	h.DB.QueryRow(
		`SELECT COUNT(*), COALESCE(SUM(CASE WHEN status='completed' THEN total_price ELSE 0 END), 0),
			SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END)
		 FROM orders WHERE DATE(created_at) BETWEEN ? AND ?`+sourceCond("", source), from, to,
	).Scan(&w.Cnt, &w.Revenue, &w.CompletedCnt)
	return w
}

func (h *DashboardHandler) dayStats(dateExpr, source string) (int, int) {
	var cnt, revenue int
	h.DB.QueryRow(
		`SELECT COUNT(*), COALESCE(SUM(CASE WHEN status='completed' THEN total_price ELSE 0 END), 0)
		 FROM orders WHERE DATE(created_at) = `+dateExpr+sourceCond("", source),
	).Scan(&cnt, &revenue)
	return cnt, revenue
}

func (h *DashboardHandler) actionQueue(from, to, source string) map[string]interface{} {
	var pendingOrders int
	h.DB.QueryRow(
		`SELECT COUNT(*) FROM orders
		 WHERE status='pending' AND DATE(created_at) BETWEEN ? AND ?`+sourceCond("", source), from, to,
	).Scan(&pendingOrders)

	var pendingProofs int
	h.DB.QueryRow(
		`SELECT COUNT(DISTINCT pp.order_id) FROM payment_proofs pp
		 INNER JOIN orders o ON o.id = pp.order_id
		 WHERE pp.status='pending' AND DATE(o.created_at) BETWEEN ? AND ?`+sourceCond("o", source), from, to,
	).Scan(&pendingProofs)

	return map[string]interface{}{
		"pending_orders": pendingOrders,
		"pending_proofs": pendingProofs,
	}
}

func (h *DashboardHandler) breakdown(column string, labels []string, from, to, source string) []map[string]interface{} {
	placeholders := ""
	for i, l := range labels {
		if i > 0 {
			placeholders += ","
		}
		placeholders += "'" + l + "'"
	}

	query := `SELECT ` + column + ` AS key_value, COUNT(*) AS count,
		COALESCE(SUM(CASE WHEN status='completed' THEN total_price ELSE 0 END), 0) AS revenue
		FROM orders WHERE DATE(created_at) BETWEEN ? AND ?` + sourceCond("", source) +
		` GROUP BY ` + column + ` ORDER BY FIELD(` + column + `, ` + placeholders + `)`

	rows, err := h.DB.Query(query, from, to)
	if err != nil {
		return []map[string]interface{}{}
	}
	defer rows.Close()

	result := []map[string]interface{}{}
	for rows.Next() {
		var key string
		var count, revenue int
		rows.Scan(&key, &count, &revenue)
		result = append(result, map[string]interface{}{
			"key": key, "count": count, "revenue": revenue,
		})
	}
	return result
}

func (h *DashboardHandler) salesTrend(from, to string, spanDays int, source string) interface{} {
	rows, err := h.DB.Query(
		`SELECT DATE(created_at) AS date, COUNT(*) AS orders,
			COALESCE(SUM(CASE WHEN status='completed' THEN total_price ELSE 0 END), 0) AS revenue
		 FROM orders WHERE DATE(created_at) BETWEEN ? AND ?`+sourceCond("", source)+`
		 GROUP BY DATE(created_at) ORDER BY date ASC`, from, to,
	)
	if err != nil {
		return []map[string]interface{}{}
	}
	defer rows.Close()

	byDate := make(map[string]map[string]interface{})
	for rows.Next() {
		var t time.Time
		var orders, revenue int
		if err := rows.Scan(&t, &orders, &revenue); err != nil {
			continue
		}
		date := t.Format("2006-01-02")
		byDate[date] = map[string]interface{}{"date": date, "orders": orders, "revenue": revenue}
	}

	fromTime, _ := time.Parse("2006-01-02", from)
	var daily []map[string]interface{}
	for i := 0; i < spanDays; i++ {
		date := fromTime.AddDate(0, 0, i).Format("2006-01-02")
		if row, ok := byDate[date]; ok {
			daily = append(daily, row)
		} else {
			daily = append(daily, map[string]interface{}{"date": date, "orders": 0, "revenue": 0})
		}
	}

	if spanDays <= 92 {
		return daily
	}

	var weekly []map[string]interface{}
	for i := 0; i < spanDays; i += 7 {
		orders := 0
		revenue := 0
		for j := i; j < int(math.Min(float64(spanDays), float64(i+7))); j++ {
			orders += daily[j]["orders"].(int)
			revenue += daily[j]["revenue"].(int)
		}
		weekly = append(weekly, map[string]interface{}{
			"date": daily[i]["date"], "orders": orders, "revenue": revenue, "bucket": "week",
		})
	}
	return weekly
}

func (h *DashboardHandler) topProducts(from, to, source string) []map[string]interface{} {
	rows, err := h.DB.Query(
		`SELECT oi.product_name AS name, SUM(oi.quantity) AS quantity,
			COALESCE(SUM(CASE WHEN o.status='completed' THEN oi.subtotal ELSE 0 END), 0) AS revenue
		 FROM order_items oi INNER JOIN orders o ON o.id = oi.order_id
		 WHERE DATE(o.created_at) BETWEEN ? AND ?`+sourceCond("o", source)+`
		 GROUP BY oi.product_name ORDER BY quantity DESC, revenue DESC LIMIT 5`, from, to,
	)
	if err != nil {
		return []map[string]interface{}{}
	}
	defer rows.Close()

	result := []map[string]interface{}{}
	for rows.Next() {
		var name string
		var quantity, revenue int
		rows.Scan(&name, &quantity, &revenue)
		result = append(result, map[string]interface{}{"name": name, "quantity": quantity, "revenue": revenue})
	}
	return result
}

func (h *DashboardHandler) topCustomers(from, to, source string) []map[string]interface{} {
	rows, err := h.DB.Query(
		`SELECT COALESCE(u.name, o.customer_name) AS name, u.email AS email,
			COUNT(*) AS orders,
			COALESCE(SUM(CASE WHEN o.status='completed' THEN o.total_price ELSE 0 END), 0) AS revenue
		 FROM orders o LEFT JOIN users u ON u.id = o.user_id
		 WHERE DATE(o.created_at) BETWEEN ? AND ?`+sourceCond("o", source)+`
		 GROUP BY o.user_id, o.customer_name ORDER BY revenue DESC LIMIT 5`, from, to,
	)
	if err != nil {
		return []map[string]interface{}{}
	}
	defer rows.Close()

	result := []map[string]interface{}{}
	for rows.Next() {
		var name sql.NullString
		var email sql.NullString
		var orders, revenue int
		rows.Scan(&name, &email, &orders, &revenue)
		n := "Unknown"
		if name.Valid {
			n = name.String
		}
		var e *string
		if email.Valid {
			e = &email.String
		}
		result = append(result, map[string]interface{}{"name": n, "email": e, "orders": orders, "revenue": revenue})
	}
	return result
}

func (h *DashboardHandler) recentOrders(from, to, source string) []map[string]interface{} {
	rows, err := h.DB.Query(
		`SELECT o.id, o.order_number, o.source, o.user_id, o.customer_name, o.status, o.payment_method, o.total_price,
			o.payment_bank_name, o.payment_account_name, o.payment_account_number, o.payment_qris_image,
			o.shipping_phone, o.shipping_address, o.submitted_at, o.created_at, o.updated_at,
			COALESCE(u.name, o.customer_name), u.email
		 FROM orders o LEFT JOIN users u ON u.id = o.user_id
		 WHERE DATE(o.created_at) BETWEEN ? AND ?`+sourceCond("o", source)+`
		 ORDER BY o.created_at DESC, o.id DESC LIMIT 8`, from, to,
	)
	if err != nil {
		return []map[string]interface{}{}
	}
	defer rows.Close()

	result := []map[string]interface{}{}
	for rows.Next() {
		var id int64
		var orderNumber, source, status, paymentMethod string
		var totalPrice int
		var userID *int64
		var customerName, paymentBankName, paymentAccountName, paymentAccountNumber, paymentQRISImage, shippingPhone, shippingAddress *string
		var submittedAt *time.Time
		var createdAt, updatedAt time.Time
		var userName, userEmail *string
		rows.Scan(&id, &orderNumber, &source, &userID, &customerName, &status, &paymentMethod, &totalPrice,
			&paymentBankName, &paymentAccountName, &paymentAccountNumber, &paymentQRISImage,
			&shippingPhone, &shippingAddress, &submittedAt, &createdAt, &updatedAt,
			&userName, &userEmail)
		m := map[string]interface{}{
			"id": id, "order_number": orderNumber, "source": source, "user_id": userID,
			"customer_name": customerName, "status": status, "payment_method": paymentMethod,
			"total_price": totalPrice, "payment_bank_name": paymentBankName,
			"payment_account_name": paymentAccountName, "payment_account_number": paymentAccountNumber,
			"payment_qris_image": paymentQRISImage, "shipping_phone": shippingPhone,
			"shipping_address": shippingAddress, "submitted_at": submittedAt,
			"created_at": createdAt, "updated_at": updatedAt,
			"user_name": userName, "user_email": userEmail,
		}
		result = append(result, m)
	}
	return result
}

func resolveRange(r *http.Request) (string, string, int, error) {
	fromRaw := r.URL.Query().Get("from")
	toRaw := r.URL.Query().Get("to")

	if fromRaw == "" && toRaw == "" {
		days, _ := strconv.Atoi(r.URL.Query().Get("days"))
		if days < 1 {
			days = 30
		}
		if days > 90 {
			days = 90
		}
		to := time.Now().Format("2006-01-02")
		from := time.Now().AddDate(0, 0, -(days - 1)).Format("2006-01-02")
		return from, to, days, nil
	}

	from := fromRaw
	to := toRaw
	if from == "" {
		t, _ := time.Parse("2006-01-02", to)
		if !t.IsZero() {
			from = t.AddDate(0, 0, -30).Format("2006-01-02")
		}
	}
	if to == "" {
		t, _ := time.Parse("2006-01-02", from)
		if !t.IsZero() {
			to = t.AddDate(0, 0, 30).Format("2006-01-02")
		}
	}

	if from > to {
		return "", "", 0, errStr("Start date cannot be after the end date")
	}

	fromTime, _ := time.Parse("2006-01-02", from)
	toTime, _ := time.Parse("2006-01-02", to)
	spanDays := int(toTime.Sub(fromTime).Hours()/24) + 1
	if spanDays > 366 {
		return "", "", 0, errStr("Date range is too large (max 366 days)")
	}

	return from, to, spanDays, nil
}

func changePercent(current, previous int) int {
	if previous > 0 {
		return int(math.Round(float64(current-previous) / float64(previous) * 100))
	}
	if current > 0 {
		return 100
	}
	return 0
}

// sourceCond returns a SQL condition to filter by source. The table alias is
// used for queries that alias the orders table (e.g. "o"). When empty, no
// alias prefix is added.
func sourceCond(alias, source string) string {
	if source == "" {
		return ""
	}
	col := "source"
	if alias != "" {
		col = alias + ".source"
	}
	return " AND " + col + " = '" + source + "'"
}

func countTable(db *sql.DB, table string) (int, error) {
	var count int
	err := db.QueryRow("SELECT COUNT(*) FROM " + table).Scan(&count)
	return count, err
}

func countQuery(db *sql.DB, query string) (int, error) {
	var count int
	err := db.QueryRow(query).Scan(&count)
	return count, err
}

type errStr string

func (e errStr) Error() string { return string(e) }
