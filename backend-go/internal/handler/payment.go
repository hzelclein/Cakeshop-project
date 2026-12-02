package handler

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"cake-shop-backend/internal/helper"
	"cake-shop-backend/internal/middleware"
	"cake-shop-backend/internal/model"
)

type PaymentHandler struct {
	DB *sql.DB
}

func (h *PaymentHandler) PublicIndex(w http.ResponseWriter, r *http.Request) {
	settings, _ := model.AllPaymentSettings(h.DB)
	var active []model.PaymentSetting
	for _, s := range settings {
		if s.IsActive {
			active = append(active, s)
		}
	}
	helper.SuccessList(w, "Active payment settings retrieved successfully", active)
}

func (h *PaymentHandler) AdminIndex(w http.ResponseWriter, r *http.Request) {
	settings, _ := model.AllPaymentSettings(h.DB)
	helper.SuccessList(w, "Payment settings retrieved successfully", settings)
}

func (h *PaymentHandler) UpdateCOD(w http.ResponseWriter, r *http.Request) {
	var input struct {
		IsActive interface{} `json:"is_active"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}

	isActive, ok := parseBool(input.IsActive)
	if !ok {
		helper.Error(w, "Validation failed", map[string]string{"is_active": "is_active must be a boolean"}, http.StatusUnprocessableEntity)
		return
	}

	model.UpsertPaymentSetting(h.DB, "cod", nil, nil, nil, nil, isActive)
	setting, _ := model.FindPaymentSettingByType(h.DB, "cod")
	helper.Success(w, "COD payment setting updated", setting)
}

func (h *PaymentHandler) UpdateTransfer(w http.ResponseWriter, r *http.Request) {
	var input struct {
		BankName      string      `json:"bank_name"`
		AccountName   string      `json:"account_name"`
		AccountNumber string      `json:"account_number"`
		IsActive      interface{} `json:"is_active"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}

	isActive, ok := parseBool(input.IsActive)
	errors := map[string]string{}
	if !ok {
		errors["is_active"] = "is_active must be a boolean"
	}
	input.BankName = strings.TrimSpace(input.BankName)
	input.AccountName = strings.TrimSpace(input.AccountName)
	input.AccountNumber = strings.TrimSpace(input.AccountNumber)
	if input.BankName == "" {
		errors["bank_name"] = "Bank name is required"
	}
	if input.AccountName == "" {
		errors["account_name"] = "Account name is required"
	}
	if input.AccountNumber == "" {
		errors["account_number"] = "Account number is required"
	}

	if len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	model.UpsertPaymentSetting(h.DB, "transfer", &input.BankName, &input.AccountName, &input.AccountNumber, nil, isActive)
	setting, _ := model.FindPaymentSettingByType(h.DB, "transfer")
	helper.Success(w, "Transfer payment setting updated", setting)
}

func (h *PaymentHandler) UpdateQRIS(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(5 << 20); err != nil {
		helper.Error(w, "Invalid form data", nil, http.StatusBadRequest)
		return
	}

	isActiveStr := r.FormValue("is_active")
	isActive := isActiveStr == "true" || isActiveStr == "1"

	existing, _ := model.FindPaymentSettingByType(h.DB, "qris")
	qrisImage := ""
	if existing != nil && existing.QRISImage != nil {
		qrisImage = *existing.QRISImage
	}

	file, header, err := r.FormFile("qris_image")
	if err == nil {
		path, err := helper.UploadFile(file, header, "qris", 2<<20)
		if err != nil {
			helper.Error(w, err.Error(), nil, http.StatusUnprocessableEntity)
			return
		}
		if existing != nil && existing.QRISImage != nil {
			helper.DeleteFile(*existing.QRISImage)
		}
		qrisImage = path
	}

	var qrisPtr *string
	if qrisImage != "" {
		qrisPtr = &qrisImage
	}

	model.UpsertPaymentSetting(h.DB, "qris", nil, nil, nil, qrisPtr, isActive)
	setting, _ := model.FindPaymentSettingByType(h.DB, "qris")
	helper.Success(w, "QRIS payment setting updated", setting)
}

func (h *PaymentHandler) AdminIndexProofs(w http.ResponseWriter, r *http.Request) {
	search := strings.TrimSpace(r.URL.Query().Get("search"))
	searchID := extractSearchID(search)
	status := strings.TrimSpace(r.URL.Query().Get("status"))

	if status != "" && status != "pending" && status != "approved" && status != "rejected" {
		helper.Error(w, "Invalid status filter", map[string]string{"status": "status must be one of: pending, approved, rejected"}, http.StatusUnprocessableEntity)
		return
	}

	proofs, err := model.SearchPaymentProofs(h.DB, search, searchID, status)
	if err != nil {
		helper.Error(w, "Failed to fetch payment proofs", nil, http.StatusInternalServerError)
		return
	}
	helper.SuccessList(w, "Payment proofs retrieved successfully", proofs)
}

func (h *PaymentHandler) ApproveProof(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid proof ID", nil, http.StatusBadRequest)
		return
	}

	proof, err := model.FindPaymentProofByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Payment proof not found", nil, http.StatusNotFound)
		return
	}
	if proof.Status != "pending" {
		helper.Error(w, "Payment proof already verified", map[string]string{"status": "Only pending proofs can be approved"}, http.StatusUnprocessableEntity)
		return
	}

	admin := middleware.GetUser(r)

	tx, err := h.DB.Begin()
	if err != nil {
		helper.Error(w, "Failed to approve payment proof", nil, http.StatusInternalServerError)
		return
	}

	model.SetPaymentProofStatus(tx, proof.ID, "approved", admin.ID, nil)
	model.UpdateOrderStatus(tx, proof.OrderID, "process")
	if err := tx.Commit(); err != nil {
		helper.Error(w, "Failed to approve payment proof", nil, http.StatusInternalServerError)
		return
	}

	fullOrder, _ := model.FindOrderByID(h.DB, proof.OrderID)
	if fullOrder.UserID != nil && *fullOrder.UserID > 0 {
		go helper.NotifyUser(h.DB, *fullOrder.UserID, "payment_approved", "Pembayaran disetujui",
			strPtr(fmt.Sprintf("Pembayaran untuk order %s telah disetujui", fullOrder.OrderNumber)),
			map[string]interface{}{
				"order_id": proof.OrderID, "order_number": fullOrder.OrderNumber, "status": "approved",
			})
	}
	go helper.NotifyAdmins(h.DB, "dashboard_update", "Dashboard update", nil,
		map[string]interface{}{"trigger": "payment_approved", "order_id": proof.OrderID})

	updatedProof, _ := model.FindPaymentProofByID(h.DB, proof.ID)
	helper.Success(w, "Payment proof approved", updatedProof)
}

func (h *PaymentHandler) RejectProof(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid proof ID", nil, http.StatusBadRequest)
		return
	}

	proof, err := model.FindPaymentProofByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Payment proof not found", nil, http.StatusNotFound)
		return
	}
	if proof.Status != "pending" {
		helper.Error(w, "Payment proof already verified", map[string]string{"status": "Only pending proofs can be rejected"}, http.StatusUnprocessableEntity)
		return
	}

	var input struct {
		RejectionReason string `json:"rejection_reason"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}
	input.RejectionReason = strings.TrimSpace(input.RejectionReason)
	if input.RejectionReason == "" {
		helper.Error(w, "Validation failed", map[string]string{"rejection_reason": "rejection_reason is required"}, http.StatusUnprocessableEntity)
		return
	}

	admin := middleware.GetUser(r)

	tx, err := h.DB.Begin()
	if err != nil {
		helper.Error(w, "Failed to reject payment proof", nil, http.StatusInternalServerError)
		return
	}

	model.SetPaymentProofStatus(tx, proof.ID, "rejected", admin.ID, &input.RejectionReason)
	model.UpdateOrderStatus(tx, proof.OrderID, "cancelled")
	if err := tx.Commit(); err != nil {
		helper.Error(w, "Failed to reject payment proof", nil, http.StatusInternalServerError)
		return
	}

	fullOrder, _ := model.FindOrderByID(h.DB, proof.OrderID)
	if fullOrder.UserID != nil && *fullOrder.UserID > 0 {
		go helper.NotifyUser(h.DB, *fullOrder.UserID, "payment_rejected", "Pembayaran ditolak",
			strPtr(fmt.Sprintf("Pembayaran untuk order %s ditolak: %s", fullOrder.OrderNumber, input.RejectionReason)),
			map[string]interface{}{
				"order_id": proof.OrderID, "order_number": fullOrder.OrderNumber,
				"status": "rejected", "reason": input.RejectionReason,
			})
	}
	go helper.NotifyAdmins(h.DB, "dashboard_update", "Dashboard update", nil,
		map[string]interface{}{"trigger": "payment_rejected", "order_id": proof.OrderID})

	updatedProof, _ := model.FindPaymentProofByID(h.DB, proof.ID)
	helper.Success(w, "Payment proof rejected", updatedProof)
}

func parseBool(v interface{}) (bool, bool) {
	switch val := v.(type) {
	case bool:
		return val, true
	case float64:
		return val == 1, true
	case string:
		switch strings.ToLower(val) {
		case "1", "true", "on", "yes":
			return true, true
		case "0", "false", "off", "no", "":
			return false, true
		}
	}
	return false, false
}
