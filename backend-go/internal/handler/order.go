package handler

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"math"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"cake-shop-backend/internal/helper"
	"cake-shop-backend/internal/middleware"
	"cake-shop-backend/internal/model"
)

var (
	PAYMENT_METHODS       = map[string]bool{"cod": true, "transfer": true, "qris": true}
	PROOF_PAYMENT_METHODS = map[string]bool{"transfer": true, "qris": true}
	ORDER_STATUSES        = map[string]bool{"pending": true, "process": true, "delivery": true, "completed": true, "cancelled": true}
	VALID_TRANSITIONS     = map[string][]string{
		"pending":   {"process", "cancelled"},
		"process":   {"delivery", "cancelled"},
		"delivery":  {"completed"},
		"completed": {},
		"cancelled": {},
	}
	STATUS_LABELS = map[string]string{
		"pending": "Pending", "process": "Diproses", "delivery": "Dikirim",
		"completed": "Selesai", "cancelled": "Dibatalkan",
	}
)

type OrderHandler struct {
	DB *sql.DB
}

func (h *OrderHandler) Store(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	if user == nil {
		helper.Error(w, "Unauthenticated", nil, http.StatusUnauthorized)
		return
	}

	var input struct {
		Items         []orderItemInput `json:"items"`
		PaymentMethod string           `json:"payment_method"`
		Phone         string           `json:"phone"`
		Address       string           `json:"address"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}

	if errors := validateOrderInput(input); len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	setting, err := model.FindPaymentSettingByType(h.DB, input.PaymentMethod)
	if err != nil || !setting.IsActive {
		helper.Error(w, "Payment method is not active", map[string]string{"payment_method": "Payment method is not active"}, http.StatusUnprocessableEntity)
		return
	}

	type lineItem struct {
		ProductID     int64
		ProductName   string
		Variant       *string
		Customization []string
		Quantity      int
		UnitPrice     int
		Subtotal      int
	}
	var lineItems []lineItem
	total := 0

	for _, item := range input.Items {
		product, err := model.FindProductByID(h.DB, item.ProductID)
		if err != nil {
			helper.Error(w, "Product not found", map[string]string{"items": fmt.Sprintf("Product with id %d was not found", item.ProductID)}, http.StatusUnprocessableEntity)
			return
		}

		variants := strings.Trim(product.Variants, "[]")
		if variants == "" {
			variants = ""
		}
		// validate variant
		if item.Variant != nil && *item.Variant != "" {
			if !strings.Contains(product.Variants, *item.Variant) {
				helper.Error(w, "Invalid variant", map[string]string{"items": fmt.Sprintf("Variant '%s' is not available for product %s", *item.Variant, product.Name)}, http.StatusUnprocessableEntity)
				return
			}
		}

		unitPrice := model.DiscountPrice(product.Price, product.DiscountPercent)
		quantity := item.Quantity
		subtotal := unitPrice * quantity
		total += subtotal

		lineItems = append(lineItems, lineItem{
			ProductID:     product.ID,
			ProductName:   product.Name,
			Variant:       item.Variant,
			Customization: item.Customization,
			Quantity:      quantity,
			UnitPrice:     unitPrice,
			Subtotal:      subtotal,
		})
	}

	tx, err := h.DB.Begin()
	if err != nil {
		helper.Error(w, "Failed to create order", nil, http.StatusInternalServerError)
		return
	}

	order := &model.Order{
		OrderNumber:          generateOrderNumber(),
		Source:               "website",
		UserID:               &user.ID,
		Status:               "pending",
		PaymentMethod:        input.PaymentMethod,
		TotalPrice:           total,
		PaymentBankName:      setting.BankName,
		PaymentAccountName:   setting.AccountName,
		PaymentAccountNumber: setting.AccountNumber,
		PaymentQRISImage:     setting.QRISImage,
		ShippingPhone:        &input.Phone,
		ShippingAddress:      &input.Address,
	}

	orderID, err := model.CreateOrder(tx, order)
	if err != nil {
		tx.Rollback()
		helper.Error(w, "Failed to create order", nil, http.StatusInternalServerError)
		return
	}

	for _, li := range lineItems {
		item := &model.OrderItem{
			OrderID:     orderID,
			ProductID:   li.ProductID,
			ProductName: li.ProductName,
			Quantity:    li.Quantity,
			UnitPrice:   li.UnitPrice,
			Subtotal:    li.Subtotal,
		}
		if li.Variant != nil {
			b, _ := json.Marshal(*li.Variant)
			s := string(b)
			item.Variant = &s
		}
		if len(li.Customization) > 0 {
			b, _ := json.Marshal(li.Customization)
			s := string(b)
			item.Customization = &s
		}
		if err := model.CreateOrderItem(tx, item); err != nil {
			tx.Rollback()
			log.Printf("[orderitems] insert error, rolling back order %d: %v", orderID, err)
			helper.Error(w, "Failed to create order", nil, http.StatusInternalServerError)
			return
		}
	}

	if err := tx.Commit(); err != nil {
		helper.Error(w, "Failed to create order", nil, http.StatusInternalServerError)
		return
	}

	model.UpdateContact(h.DB, user.ID, input.Phone, input.Address)

	orderRow, _ := model.FindOrderByID(h.DB, orderID)
	go helper.NotifyAdmins(h.DB, "new_order", "Order baru",
		strPtr(fmt.Sprintf("%s — Rp %s", user.Name, formatPrice(total))),
		map[string]interface{}{
			"order_id": orderID, "order_number": orderRow.OrderNumber,
			"total_price": total, "customer_name": user.Name,
		})

	detail := orderDetail(h.DB, orderRow)
	helper.Created(w, "Order created successfully", detail)
}

func (h *OrderHandler) Index(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	orders, _ := model.OrdersForUser(h.DB, user.ID)
	orderIDs := make([]int64, len(orders))
	for i, o := range orders {
		orderIDs[i] = o.ID
	}
	items, _ := model.OrderItemsForOrders(h.DB, orderIDs)
	itemsByOrder := groupItemsByOrder(items)

	result := make([]map[string]interface{}, len(orders))
	for i, o := range orders {
		m := model.OrderToMap(&o)
		m["items"] = formatItems(itemsByOrder[o.ID])
		result[i] = m
	}
	helper.SuccessList(w, "Orders retrieved successfully", result)
}

func (h *OrderHandler) Show(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid order ID", nil, http.StatusBadRequest)
		return
	}

	order, err := model.FindOrderByID(h.DB, id)
	if err != nil || (order.UserID == nil || *order.UserID != user.ID) {
		helper.Error(w, "Order not found", nil, http.StatusNotFound)
		return
	}

	helper.Success(w, "Order retrieved successfully", orderDetail(h.DB, order))
}

func (h *OrderHandler) AdminIndex(w http.ResponseWriter, r *http.Request) {
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	perPage, _ := strconv.Atoi(r.URL.Query().Get("per_page"))
	if perPage < 1 || perPage > 50 {
		perPage = 10
	}
	search := strings.TrimSpace(r.URL.Query().Get("search"))
	searchID := extractSearchID(search)
	source := strings.TrimSpace(r.URL.Query().Get("source"))
	status := strings.TrimSpace(r.URL.Query().Get("status"))

	if source != "" && source != "website" && source != "manual" {
		helper.Error(w, "Invalid source filter", map[string]string{"source": "source must be one of: website, manual"}, http.StatusUnprocessableEntity)
		return
	}
	if status != "" && !ORDER_STATUSES[status] {
		helper.Error(w, "Invalid status filter", map[string]string{"status": "status must be one of: pending, process, delivery, completed, cancelled"}, http.StatusUnprocessableEntity)
		return
	}

	total, _ := model.CountOrders(h.DB, search, searchID, source, status)
	lastPage := int(math.Ceil(float64(total) / float64(perPage)))
	if lastPage < 1 {
		lastPage = 1
	}
	if page > lastPage {
		page = lastPage
	}

	orders, _ := model.OrdersForAdmin(h.DB, perPage, (page-1)*perPage, search, searchID, source, status)
	orderIDs := make([]int64, len(orders))
	for i, o := range orders {
		orderIDs[i] = o.ID
	}
	items, _ := model.OrderItemsForOrders(h.DB, orderIDs)
	proofs, _ := model.PaymentProofsForOrders(h.DB, orderIDs)
	itemsByOrder := groupItemsByOrder(items)
	proofsByOrder := groupProofsByOrder(proofs)

	result := make([]map[string]interface{}, len(orders))
	for i, o := range orders {
		m := model.OrderWithUserToMap(&o)
		m["items"] = formatItems(itemsByOrder[o.ID])
		m["proofs"] = proofsByOrder[o.ID]
		result[i] = m
	}

	helper.Success(w, "Orders retrieved successfully", map[string]interface{}{
		"orders": result,
		"pagination": map[string]interface{}{
			"page":      page,
			"per_page":  perPage,
			"total":     total,
			"last_page": lastPage,
		},
	})
}

func (h *OrderHandler) AdminShow(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid order ID", nil, http.StatusBadRequest)
		return
	}
	order, err := model.FindOrderWithUser(h.DB, id)
	if err != nil {
		helper.Error(w, "Order not found", nil, http.StatusNotFound)
		return
	}
	helper.Success(w, "Order retrieved successfully", orderDetail(h.DB, order))
}

func (h *OrderHandler) UploadProof(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid order ID", nil, http.StatusBadRequest)
		return
	}

	order, err := model.FindOrderByID(h.DB, id)
	if err != nil || (order.UserID == nil || *order.UserID != user.ID) {
		helper.Error(w, "Order not found", nil, http.StatusNotFound)
		return
	}

	if !PROOF_PAYMENT_METHODS[order.PaymentMethod] {
		helper.Error(w, "Payment proof is not required for this order",
			map[string]string{"proof": "Payment proof is only required for transfer and qris orders"}, http.StatusUnprocessableEntity)
		return
	}

	if order.Status != "pending" {
		helper.Error(w, "Order is not pending",
			map[string]string{"proof": "Payment proof can only be uploaded while the order is pending"}, http.StatusUnprocessableEntity)
		return
	}

	file, header, err := r.FormFile("proof")
	if err != nil {
		helper.Error(w, "No file uploaded", map[string]string{"proof": "proof file is required"}, http.StatusUnprocessableEntity)
		return
	}

	path, err := helper.UploadFile(file, header, "payment-proofs", 5<<20)
	if err != nil {
		helper.Error(w, err.Error(), nil, http.StatusUnprocessableEntity)
		return
	}

	proofID, _ := model.CreatePaymentProof(h.DB, id, path)

	go helper.NotifyAdmins(h.DB, "proof_uploaded", "Bukti pembayaran",
		strPtr(fmt.Sprintf("Order %s — bukti bayar baru", order.OrderNumber)),
		map[string]interface{}{
			"order_id": id, "order_number": order.OrderNumber, "proof_id": proofID,
		})

	helper.Created(w, "Payment proof uploaded successfully", map[string]interface{}{
		"id": proofID, "order_id": id, "file_path": path, "status": "pending", "order_status": order.Status,
	})
}

func (h *OrderHandler) Submit(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid order ID", nil, http.StatusBadRequest)
		return
	}

	order, err := model.FindOrderByID(h.DB, id)
	if err != nil || (order.UserID == nil || *order.UserID != user.ID) {
		helper.Error(w, "Order not found", nil, http.StatusNotFound)
		return
	}

	if order.Status != "pending" {
		helper.Error(w, "Order is not pending", map[string]string{"order": "Only pending orders can be submitted"}, http.StatusUnprocessableEntity)
		return
	}

	if order.SubmittedAt != nil {
		helper.Error(w, "Order already submitted", map[string]string{"order": "This order has already been sent to the admin"}, http.StatusUnprocessableEntity)
		return
	}

	if !PROOF_PAYMENT_METHODS[order.PaymentMethod] {
		helper.Error(w, "Order does not require payment proof", map[string]string{"order": "Payment proof is only required for transfer and qris orders"}, http.StatusUnprocessableEntity)
		return
	}

	proofs, _ := model.PaymentProofsForOrder(h.DB, id)
	if len(proofs) == 0 {
		helper.Error(w, "Payment proof is required", map[string]string{"order": "Upload your payment proof before sending the order"}, http.StatusUnprocessableEntity)
		return
	}

	model.SubmitOrder(h.DB, id)
	updated, _ := model.FindOrderByID(h.DB, id)
	helper.Success(w, "Order submitted successfully", orderDetail(h.DB, updated))
}

func (h *OrderHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid order ID", nil, http.StatusBadRequest)
		return
	}

	order, err := model.FindOrderByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Order not found", nil, http.StatusNotFound)
		return
	}

	var input struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}

	if !ORDER_STATUSES[input.Status] {
		helper.Error(w, "Validation failed", map[string]string{"status": "status must be one of: pending, process, delivery, completed, cancelled"}, http.StatusUnprocessableEntity)
		return
	}

	current := order.Status
	if current == input.Status {
		helper.Error(w, "Invalid status transition", map[string]string{"status": fmt.Sprintf("Order is already %s", current)}, http.StatusUnprocessableEntity)
		return
	}

	allowed := VALID_TRANSITIONS[current]
	valid := false
	for _, s := range allowed {
		if s == input.Status {
			valid = true
			break
		}
	}
	if !valid {
		helper.Error(w, "Invalid status transition", map[string]string{"status": fmt.Sprintf("Cannot change order status from %s to %s", current, input.Status)}, http.StatusUnprocessableEntity)
		return
	}

	if current == "pending" && input.Status == "process" && PROOF_PAYMENT_METHODS[order.PaymentMethod] {
		hasApproved, _ := model.HasApprovedProof(h.DB, id)
		if !hasApproved {
			helper.Error(w, "Payment proof must be approved first",
				map[string]string{"status": "Transfer/QRIS orders require an approved payment proof to be processed"}, http.StatusUnprocessableEntity)
			return
		}
	}

	model.UpdateOrderStatus(h.DB, id, input.Status)

	if order.UserID != nil && *order.UserID > 0 {
		go helper.NotifyUser(h.DB, *order.UserID, "status_change", "Status diperbarui",
			strPtr(fmt.Sprintf("Order %s → %s", order.OrderNumber, STATUS_LABELS[input.Status])),
			map[string]interface{}{
				"order_id": id, "order_number": order.OrderNumber, "status": input.Status, "old_status": current,
			})
	}

	if input.Status == "completed" || input.Status == "cancelled" {
		go helper.NotifyAdmins(h.DB, "dashboard_update", "Dashboard update", nil,
			map[string]interface{}{"trigger": "status_change", "order_id": id})
	}

	updated, _ := model.FindOrderByID(h.DB, id)
	helper.Success(w, "Order status updated successfully", model.OrderToMap(updated))
}

func orderDetail(db *sql.DB, order *model.Order) map[string]interface{} {
	m := model.OrderToMap(order)
	items, _ := model.OrderItemsForOrder(db, order.ID)
	m["items"] = formatItems(items)
	proofs, _ := model.PaymentProofsForOrder(db, order.ID)
	m["proofs"] = proofs
	return m
}

func formatItems(items []model.OrderItem) []map[string]interface{} {
	result := make([]map[string]interface{}, len(items))
	for i, item := range items {
		result[i] = model.OrderItemToMap(&item)
	}
	return result
}

func groupItemsByOrder(items []model.OrderItem) map[int64][]model.OrderItem {
	grouped := make(map[int64][]model.OrderItem)
	for _, item := range items {
		grouped[item.OrderID] = append(grouped[item.OrderID], item)
	}
	return grouped
}

func groupProofsByOrder(proofs []model.PaymentProof) map[int64][]model.PaymentProof {
	grouped := make(map[int64][]model.PaymentProof)
	for _, p := range proofs {
		grouped[p.OrderID] = append(grouped[p.OrderID], p)
	}
	return grouped
}

func generateOrderNumber() string {
	b := make([]byte, 3)
	rand.Read(b)
	return fmt.Sprintf("ORD-%s-%s", time.Now().Format("20060102150405"), strings.ToUpper(fmt.Sprintf("%x", b)))
}

func extractSearchID(search string) *int64 {
	re := regexp.MustCompile(`\d+`)
	match := re.FindString(search)
	if match != "" {
		n, _ := strconv.ParseInt(match, 10, 64)
		return &n
	}
	return nil
}

func strPtr(s string) *string { return &s }
func formatPrice(n int) string {
	s := strconv.Itoa(n)
	result := ""
	for i, c := range s {
		if i > 0 && (len(s)-i)%3 == 0 {
			result += "."
		}
		result += string(c)
	}
	return result
}

type orderItemInput struct {
	ProductID     int64    `json:"product_id"`
	Quantity      int      `json:"quantity"`
	Variant       *string  `json:"variant"`
	Customization []string `json:"customization"`
}

func validateOrderInput(input struct {
	Items         []orderItemInput `json:"items"`
	PaymentMethod string           `json:"payment_method"`
	Phone         string           `json:"phone"`
	Address       string           `json:"address"`
}) map[string]string {
	errors := map[string]string{}

	if len(input.Items) == 0 {
		errors["items"] = "Items must be a non-empty array"
		return errors
	}
	for i, item := range input.Items {
		if item.ProductID <= 0 {
			errors[fmt.Sprintf("items.%d.product_id", i)] = "product_id must be a positive integer"
		}
		if item.Quantity <= 0 {
			errors[fmt.Sprintf("items.%d.quantity", i)] = "quantity must be a positive integer"
		}
	}

	if !PAYMENT_METHODS[input.PaymentMethod] {
		errors["payment_method"] = "payment_method must be one of: cod, transfer, qris"
	}

	input.Phone = strings.TrimSpace(input.Phone)
	input.Address = strings.TrimSpace(input.Address)

	if input.Phone == "" {
		errors["phone"] = "Phone number is required"
	} else if !isValidPhone(input.Phone) {
		errors["phone"] = "Phone must be a valid phone number (8-20 digits)"
	}
	if input.Address == "" {
		errors["address"] = "Full home address is required"
	} else if len(input.Address) < 10 {
		errors["address"] = "Please enter your complete home address (min 10 characters)"
	}

	return errors
}
