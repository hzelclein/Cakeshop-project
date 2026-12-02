package model

import (
	"database/sql"
	"strings"
	"time"
)

type Order struct {
	ID                   int64      `json:"id"`
	OrderNumber          string     `json:"order_number"`
	Source               string     `json:"source"`
	UserID               *int64     `json:"user_id"`
	CustomerName         *string    `json:"customer_name"`
	Status               string     `json:"status"`
	PaymentMethod        string     `json:"payment_method"`
	TotalPrice           int        `json:"total_price"`
	PaymentBankName      *string    `json:"payment_bank_name"`
	PaymentAccountName   *string    `json:"payment_account_name"`
	PaymentAccountNumber *string    `json:"payment_account_number"`
	PaymentQRISImage     *string    `json:"payment_qris_image"`
	ShippingPhone        *string    `json:"shipping_phone"`
	ShippingAddress      *string    `json:"shipping_address"`
	SubmittedAt          *time.Time `json:"submitted_at"`
	CreatedAt            time.Time  `json:"created_at"`
	UpdatedAt            time.Time  `json:"updated_at"`

	UserName  *string `json:"user_name,omitempty"`
	UserEmail *string `json:"user_email,omitempty"`
}

type Executer interface {
	Exec(query string, args ...interface{}) (sql.Result, error)
}

func CreateOrder(db Executer, o *Order) (int64, error) {
	res, err := db.Exec(
		`INSERT INTO orders (order_number, source, user_id, customer_name, status, payment_method, total_price,
			payment_bank_name, payment_account_name, payment_account_number, payment_qris_image,
			shipping_phone, shipping_address)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		o.OrderNumber, o.Source, o.UserID, o.CustomerName, o.Status, o.PaymentMethod, o.TotalPrice,
		o.PaymentBankName, o.PaymentAccountName, o.PaymentAccountNumber, o.PaymentQRISImage,
		o.ShippingPhone, o.ShippingAddress,
	)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func FindOrderByID(db *sql.DB, id int64) (*Order, error) {
	o := &Order{}
	err := db.QueryRow(
		`SELECT id, order_number, source, user_id, customer_name, status, payment_method, total_price,
			payment_bank_name, payment_account_name, payment_account_number, payment_qris_image,
			shipping_phone, shipping_address, submitted_at, created_at, updated_at
		 FROM orders WHERE id = ? LIMIT 1`, id,
	).Scan(&o.ID, &o.OrderNumber, &o.Source, &o.UserID, &o.CustomerName, &o.Status, &o.PaymentMethod, &o.TotalPrice,
		&o.PaymentBankName, &o.PaymentAccountName, &o.PaymentAccountNumber, &o.PaymentQRISImage,
		&o.ShippingPhone, &o.ShippingAddress, &o.SubmittedAt, &o.CreatedAt, &o.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return o, nil
}

func FindOrderWithUser(db *sql.DB, id int64) (*Order, error) {
	o := &Order{}
	err := db.QueryRow(
		`SELECT o.id, o.order_number, o.source, o.user_id, o.customer_name, o.status, o.payment_method, o.total_price,
			o.payment_bank_name, o.payment_account_name, o.payment_account_number, o.payment_qris_image,
			o.shipping_phone, o.shipping_address, o.submitted_at, o.created_at, o.updated_at,
			COALESCE(u.name, o.customer_name), u.email
		 FROM orders o LEFT JOIN users u ON u.id = o.user_id
		 WHERE o.id = ? LIMIT 1`, id,
	).Scan(&o.ID, &o.OrderNumber, &o.Source, &o.UserID, &o.CustomerName, &o.Status, &o.PaymentMethod, &o.TotalPrice,
		&o.PaymentBankName, &o.PaymentAccountName, &o.PaymentAccountNumber, &o.PaymentQRISImage,
		&o.ShippingPhone, &o.ShippingAddress, &o.SubmittedAt, &o.CreatedAt, &o.UpdatedAt,
		&o.UserName, &o.UserEmail)
	if err != nil {
		return nil, err
	}
	return o, nil
}

func OrdersForUser(db *sql.DB, userID int64) ([]Order, error) {
	rows, err := db.Query(
		`SELECT id, order_number, source, user_id, customer_name, status, payment_method, total_price,
			payment_bank_name, payment_account_name, payment_account_number, payment_qris_image,
			shipping_phone, shipping_address, submitted_at, created_at, updated_at
		 FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC`, userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanOrders(rows)
}

func UpdateOrderStatus(db Executer, id int64, status string) error {
	_, err := db.Exec("UPDATE orders SET status = ? WHERE id = ?", status, id)
	return err
}

func SubmitOrder(db Executer, id int64) error {
	_, err := db.Exec("UPDATE orders SET submitted_at = NOW() WHERE id = ?", id)
	return err
}

func UpdateOrder(db Executer, id int64, o *Order) error {
	_, err := db.Exec(
		`UPDATE orders SET user_id=?, customer_name=?, status=?, payment_method=?, total_price=?,
			payment_bank_name=?, payment_account_name=?, payment_account_number=?, payment_qris_image=?,
			shipping_phone=?, shipping_address=? WHERE id=?`,
		o.UserID, o.CustomerName, o.Status, o.PaymentMethod, o.TotalPrice,
		o.PaymentBankName, o.PaymentAccountName, o.PaymentAccountNumber, o.PaymentQRISImage,
		o.ShippingPhone, o.ShippingAddress, id,
	)
	return err
}

func DeleteOrder(db *sql.DB, id int64) error {
	_, err := db.Exec("DELETE FROM orders WHERE id = ?", id)
	return err
}

func CountOrders(db *sql.DB, search string, searchID *int64, source string, status string) (int, error) {
	where, args := orderWhere(search, searchID, source, status)
	var count int
	err := db.QueryRow("SELECT COUNT(*) FROM orders o"+where, args...).Scan(&count)
	return count, err
}

func OrdersForAdmin(db *sql.DB, limit, offset int, search string, searchID *int64, source string, status string) ([]Order, error) {
	where, args := orderWhere(search, searchID, source, status)
	args = append(args, limit, offset)
	rows, err := db.Query(
		`SELECT o.id, o.order_number, o.source, o.user_id, o.customer_name, o.status, o.payment_method, o.total_price,
			o.payment_bank_name, o.payment_account_name, o.payment_account_number, o.payment_qris_image,
			o.shipping_phone, o.shipping_address, o.submitted_at, o.created_at, o.updated_at,
			COALESCE(u.name, o.customer_name), u.email
		 FROM orders o LEFT JOIN users u ON u.id = o.user_id`+where+
			` ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`, args...,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var orders []Order
	for rows.Next() {
		var o Order
		rows.Scan(&o.ID, &o.OrderNumber, &o.Source, &o.UserID, &o.CustomerName, &o.Status, &o.PaymentMethod, &o.TotalPrice,
			&o.PaymentBankName, &o.PaymentAccountName, &o.PaymentAccountNumber, &o.PaymentQRISImage,
			&o.ShippingPhone, &o.ShippingAddress, &o.SubmittedAt, &o.CreatedAt, &o.UpdatedAt,
			&o.UserName, &o.UserEmail)
		orders = append(orders, o)
	}
	return orders, nil
}

func orderWhere(search string, searchID *int64, source string, status string) (string, []interface{}) {
	var conditions []string
	var args []interface{}

	if search != "" {
		cond := "o.order_number LIKE ?"
		args = append(args, "%"+search+"%")
		if searchID != nil {
			cond += " OR o.id = ?"
			args = append(args, *searchID)
		}
		conditions = append(conditions, "("+cond+")")
	}
	if source != "" {
		conditions = append(conditions, "o.source = ?")
		args = append(args, source)
	}
	if status != "" {
		conditions = append(conditions, "o.status = ?")
		args = append(args, status)
	}

	if len(conditions) == 0 {
		return "", args
	}
	return " WHERE " + strings.Join(conditions, " AND "), args
}

func scanOrders(rows *sql.Rows) ([]Order, error) {
	var orders []Order
	for rows.Next() {
		var o Order
		rows.Scan(&o.ID, &o.OrderNumber, &o.Source, &o.UserID, &o.CustomerName, &o.Status, &o.PaymentMethod, &o.TotalPrice,
			&o.PaymentBankName, &o.PaymentAccountName, &o.PaymentAccountNumber, &o.PaymentQRISImage,
			&o.ShippingPhone, &o.ShippingAddress, &o.SubmittedAt, &o.CreatedAt, &o.UpdatedAt)
		orders = append(orders, o)
	}
	return orders, nil
}

func OrderToMap(o *Order) map[string]interface{} {
	m := map[string]interface{}{
		"id":                     o.ID,
		"order_number":           o.OrderNumber,
		"source":                 o.Source,
		"user_id":                o.UserID,
		"customer_name":          o.CustomerName,
		"status":                 o.Status,
		"payment_method":         o.PaymentMethod,
		"total_price":            o.TotalPrice,
		"payment_bank_name":      o.PaymentBankName,
		"payment_account_name":   o.PaymentAccountName,
		"payment_account_number": o.PaymentAccountNumber,
		"payment_qris_image":     o.PaymentQRISImage,
		"shipping_phone":         o.ShippingPhone,
		"shipping_address":       o.ShippingAddress,
		"submitted_at":           o.SubmittedAt,
		"created_at":             o.CreatedAt,
		"updated_at":             o.UpdatedAt,
	}
	if o.UserName != nil {
		m["user_name"] = o.UserName
	}
	if o.UserEmail != nil {
		m["user_email"] = o.UserEmail
	}
	return m
}

func OrderWithUserToMap(o *Order) map[string]interface{} {
	m := OrderToMap(o)
	if o.UserName != nil {
		m["user_name"] = o.UserName
	}
	if o.UserEmail != nil {
		m["user_email"] = o.UserEmail
	}
	return m
}
