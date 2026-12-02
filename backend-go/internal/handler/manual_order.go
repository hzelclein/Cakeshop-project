package handler

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"strings"

	"cake-shop-backend/internal/helper"
	"cake-shop-backend/internal/model"
)

type ManualOrderHandler struct {
	DB *sql.DB
}

func (h *ManualOrderHandler) Customers(w http.ResponseWriter, r *http.Request) {
	customers, err := model.AllCustomers(h.DB)
	if err != nil {
		helper.Error(w, "Failed to fetch customers", nil, http.StatusInternalServerError)
		return
	}
	helper.Success(w, "Customers retrieved successfully", map[string]interface{}{
		"customers": customers,
	})
}

func (h *ManualOrderHandler) Store(w http.ResponseWriter, r *http.Request) {
	var input manualOrderInput
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}

	if errors := h.validate(input); len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	items, errors := h.buildItems(input.Items)
	if len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	payment := h.paymentDetails(input.PaymentMethod)
	total := 0
	for _, item := range items {
		total += item.Subtotal
	}

	customer := h.resolveCustomer(input)

	var userID *int64
	var customerName *string
	if customer.UserID > 0 {
		userID = &customer.UserID
	} else {
		customerName = &customer.CustomerName
	}

	order := &model.Order{
		OrderNumber:          generateOrderNumber(),
		Source:               "manual",
		UserID:               userID,
		CustomerName:         customerName,
		Status:               input.Status,
		PaymentMethod:        input.PaymentMethod,
		TotalPrice:           total,
		PaymentBankName:      payment.BankName,
		PaymentAccountName:   payment.AccountName,
		PaymentAccountNumber: payment.AccountNumber,
		PaymentQRISImage:     payment.QRISImage,
		ShippingPhone:        strPtr(input.Phone),
		ShippingAddress:      strPtr(input.Address),
	}

	tx, err := h.DB.Begin()
	if err != nil {
		helper.Error(w, "Failed to create order", nil, http.StatusInternalServerError)
		return
	}

	orderID, err := model.CreateOrder(tx, order)
	if err != nil {
		tx.Rollback()
		helper.Error(w, "Failed to create order", nil, http.StatusInternalServerError)
		return
	}

	for _, item := range items {
		item.OrderID = orderID
		if err := model.CreateOrderItem(tx, &item); err != nil {
			tx.Rollback()
			log.Printf("[manualorder] item insert error, rolling back order %d: %v", orderID, err)
			helper.Error(w, "Failed to create order", nil, http.StatusInternalServerError)
			return
		}
	}

	if err := tx.Commit(); err != nil {
		log.Printf("[manualorder] commit error for order %d: %v", orderID, err)
		helper.Error(w, "Failed to create order", nil, http.StatusInternalServerError)
		return
	}

	orderRow, _ := model.FindOrderWithUser(h.DB, orderID)
	customerLabel := "Walk-in"
	if userID != nil {
		customerLabel = fmt.Sprintf("User #%d", *userID)
	} else if customerName != nil && *customerName != "" {
		customerLabel = *customerName
	}

	go helper.NotifyAdmins(h.DB, "new_order", "Order manual baru",
		strPtr(fmt.Sprintf("%s — Rp %s", customerLabel, formatPrice(total))),
		map[string]interface{}{
			"order_id": orderID, "order_number": orderRow.OrderNumber,
			"total_price": total, "customer_name": customerLabel,
		})

	helper.Created(w, "Manual order created successfully", h.detail(orderRow))
}

func (h *ManualOrderHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid order ID", nil, http.StatusBadRequest)
		return
	}

	existing, err := model.FindOrderByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Order not found", nil, http.StatusNotFound)
		return
	}
	if existing.Source != "manual" {
		helper.Error(w, "Only manual orders can be updated", nil, http.StatusForbidden)
		return
	}

	var input manualOrderInput
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}

	if errors := h.validate(input); len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	items, errors := h.buildItems(input.Items)
	if len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	payment := h.paymentDetails(input.PaymentMethod)
	total := 0
	for _, item := range items {
		total += item.Subtotal
	}

	customer := h.resolveCustomer(input)

	var userID *int64
	var customerName *string
	if customer.UserID > 0 {
		userID = &customer.UserID
	} else {
		customerName = &customer.CustomerName
	}

	updateOrder := &model.Order{
		UserID:               userID,
		CustomerName:         customerName,
		Status:               input.Status,
		PaymentMethod:        input.PaymentMethod,
		TotalPrice:           total,
		PaymentBankName:      payment.BankName,
		PaymentAccountName:   payment.AccountName,
		PaymentAccountNumber: payment.AccountNumber,
		PaymentQRISImage:     payment.QRISImage,
		ShippingPhone:        strPtr(input.Phone),
		ShippingAddress:      strPtr(input.Address),
	}

	tx, err := h.DB.Begin()
	if err != nil {
		helper.Error(w, "Failed to update order", nil, http.StatusInternalServerError)
		return
	}

	if err := model.UpdateOrder(tx, id, updateOrder); err != nil {
		tx.Rollback()
		helper.Error(w, "Failed to update order", nil, http.StatusInternalServerError)
		return
	}

	if err := model.DeleteOrderItemsForOrder(tx, id); err != nil {
		tx.Rollback()
		helper.Error(w, "Failed to update order", nil, http.StatusInternalServerError)
		return
	}

	for _, item := range items {
		item.OrderID = id
		if err := model.CreateOrderItem(tx, &item); err != nil {
			tx.Rollback()
			log.Printf("[manualorder] item insert error, rolling back update of order %d: %v", id, err)
			helper.Error(w, "Failed to update order", nil, http.StatusInternalServerError)
			return
		}
	}

	if err := tx.Commit(); err != nil {
		log.Printf("[manualorder] commit error for order %d: %v", id, err)
		helper.Error(w, "Failed to update order", nil, http.StatusInternalServerError)
		return
	}

	newStatus := input.Status
	if newStatus != existing.Status && existing.UserID != nil && *existing.UserID > 0 {
		go helper.NotifyUser(h.DB, *existing.UserID, "status_change", "Status diperbarui",
			strPtr(fmt.Sprintf("Order %s → %s", existing.OrderNumber, STATUS_LABELS[newStatus])),
			map[string]interface{}{
				"order_id": id, "order_number": existing.OrderNumber, "status": newStatus, "old_status": existing.Status,
			})
	}

	if newStatus == "completed" || newStatus == "cancelled" {
		go helper.NotifyAdmins(h.DB, "dashboard_update", "Dashboard update", nil,
			map[string]interface{}{"trigger": "manual_order_update", "order_id": id})
	}

	updated, _ := model.FindOrderWithUser(h.DB, id)
	helper.Success(w, "Manual order updated successfully", h.detail(updated))
}

func (h *ManualOrderHandler) Destroy(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid order ID", nil, http.StatusBadRequest)
		return
	}

	existing, err := model.FindOrderByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Order not found", nil, http.StatusNotFound)
		return
	}
	if existing.Source != "manual" {
		helper.Error(w, "Only manual orders can be deleted", nil, http.StatusForbidden)
		return
	}

	model.DeleteOrder(h.DB, id)
	helper.Success(w, "Manual order deleted successfully", nil)
}

type manualOrderInput struct {
	UserID        interface{}       `json:"user_id"`
	CustomerName  string            `json:"customer_name"`
	Items         []manualItemInput `json:"items"`
	PaymentMethod string            `json:"payment_method"`
	Phone         string            `json:"phone"`
	Address       string            `json:"address"`
	Status        string            `json:"status"`
}

type manualItemInput struct {
	ProductID     int64    `json:"product_id"`
	Quantity      int      `json:"quantity"`
	Variant       *string  `json:"variant"`
	Customization []string `json:"customization"`
	UnitPrice     *int     `json:"unit_price"`
}

type customerResult struct {
	UserID       int64
	CustomerName string
}

func (h *ManualOrderHandler) resolveCustomer(input manualOrderInput) customerResult {
	switch v := input.UserID.(type) {
	case float64:
		if v > 0 {
			return customerResult{UserID: int64(v)}
		}
	case int64:
		if v > 0 {
			return customerResult{UserID: v}
		}
	}
	return customerResult{CustomerName: strings.TrimSpace(input.CustomerName)}
}

func (h *ManualOrderHandler) paymentDetails(method string) struct {
	BankName, AccountName, AccountNumber, QRISImage *string
} {
	setting, err := model.FindPaymentSettingByType(h.DB, method)
	if err != nil {
		return struct {
			BankName, AccountName, AccountNumber, QRISImage *string
		}{}
	}
	return struct {
		BankName, AccountName, AccountNumber, QRISImage *string
	}{
		BankName: setting.BankName, AccountName: setting.AccountName,
		AccountNumber: setting.AccountNumber, QRISImage: setting.QRISImage,
	}
}

func (h *ManualOrderHandler) buildItems(items []manualItemInput) ([]model.OrderItem, map[string]string) {
	errors := map[string]string{}
	var result []model.OrderItem

	for i, item := range items {
		product, err := model.FindProductByID(h.DB, item.ProductID)
		if err != nil {
			errors[fmt.Sprintf("items.%d.product_id", i)] = "Product does not exist"
			continue
		}

		quantity := item.Quantity
		var variant *string
		if item.Variant != nil && strings.TrimSpace(*item.Variant) != "" {
			variant = item.Variant
		}
		var customization *string
		if len(item.Customization) > 0 {
			b, _ := json.Marshal(item.Customization)
			s := string(b)
			customization = &s
		}

		unitPrice := model.DiscountPrice(product.Price, product.DiscountPercent)
		if item.UnitPrice != nil && *item.UnitPrice > 0 {
			unitPrice = *item.UnitPrice
		}

		var variantJSON *string
		if variant != nil {
			b, _ := json.Marshal(*variant)
			s := string(b)
			variantJSON = &s
		}
		var customJSON *string
		if customization != nil {
			customJSON = customization
		}

		result = append(result, model.OrderItem{
			ProductID:     product.ID,
			ProductName:   product.Name,
			Variant:       variantJSON,
			Customization: customJSON,
			Quantity:      quantity,
			UnitPrice:     unitPrice,
			Subtotal:      unitPrice * quantity,
		})
	}

	return result, errors
}

func (h *ManualOrderHandler) validate(input manualOrderInput) map[string]string {
	errors := map[string]string{}

	hasUser := false
	switch v := input.UserID.(type) {
	case float64:
		if v > 0 {
			hasUser = true
			if _, err := model.FindUserByID(h.DB, int64(v)); err != nil {
				errors["user_id"] = "user_id must reference an existing user"
			}
		}
	case int64:
		if v > 0 {
			hasUser = true
			if _, err := model.FindUserByID(h.DB, v); err != nil {
				errors["user_id"] = "user_id must reference an existing user"
			}
		}
	}

	if !hasUser && strings.TrimSpace(input.CustomerName) == "" {
		errors["customer_name"] = "Provide either an existing user (user_id) or a customer name (customer_name)"
	}

	if len(input.Items) == 0 {
		errors["items"] = "Items must be a non-empty array"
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
	if !ORDER_STATUSES[input.Status] {
		errors["status"] = "status must be one of: pending, process, delivery, completed, cancelled"
	}

	return errors
}

func (h *ManualOrderHandler) detail(order *model.Order) map[string]interface{} {
	m := model.OrderWithUserToMap(order)
	items, _ := model.OrderItemsForOrder(h.DB, order.ID)
	m["items"] = formatItems(items)
	proofs, _ := model.PaymentProofsForOrder(h.DB, order.ID)
	m["proofs"] = proofs
	return m
}
