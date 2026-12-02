package handler

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"cake-shop-backend/internal/helper"
	"cake-shop-backend/internal/model"
)

var PRODUCT_CATEGORIES = map[string]bool{
	"brownies": true, "cake": true, "hampers": true, "lainnya": true,
}

type ProductHandler struct {
	DB *sql.DB
}

func (h *ProductHandler) Index(w http.ResponseWriter, r *http.Request) {
	search := strings.TrimSpace(r.URL.Query().Get("search"))
	category := strings.TrimSpace(r.URL.Query().Get("category"))
	sort := strings.TrimSpace(r.URL.Query().Get("sort"))

	var minPrice, maxPrice *int
	if v := r.URL.Query().Get("min_price"); v != "" {
		n, _ := strconv.Atoi(v)
		minPrice = &n
	}
	if v := r.URL.Query().Get("max_price"); v != "" {
		n, _ := strconv.Atoi(v)
		maxPrice = &n
	}

	products, err := model.AllProducts(h.DB, search, category, minPrice, maxPrice, sort)
	if err != nil {
		helper.Error(w, "Failed to fetch products", nil, http.StatusInternalServerError)
		return
	}

	helper.SuccessList(w, "Products retrieved successfully", model.FormatProducts(products))
}

func (h *ProductHandler) Show(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid product ID", nil, http.StatusBadRequest)
		return
	}

	product, err := model.FindProductByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Product not found", nil, http.StatusNotFound)
		return
	}

	helper.Success(w, "Product retrieved successfully", model.FormatProduct(product))
}

func (h *ProductHandler) AdminIndex(w http.ResponseWriter, r *http.Request) {
	h.Index(w, r)
}

func (h *ProductHandler) Store(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(10 << 20); err != nil {
		helper.Error(w, "Invalid form data", nil, http.StatusBadRequest)
		return
	}

	name := strings.TrimSpace(r.FormValue("name"))
	category := strings.TrimSpace(r.FormValue("category"))
	description := strings.TrimSpace(r.FormValue("description"))
	priceStr := r.FormValue("price")
	discountStr := r.FormValue("discount_percent")
	variantsStr := r.FormValue("variants")
	customizationsStr := r.FormValue("customizations")

	errors := map[string]string{}
	if name == "" {
		errors["name"] = "Name is required"
	}
	if category != "" && !PRODUCT_CATEGORIES[category] {
		errors["category"] = "Category must be one of: brownies, cake, hampers, lainnya"
	}

	price, err := strconv.Atoi(priceStr)
	if err != nil || price < 0 {
		errors["price"] = "Price must be a non-negative integer"
	}

	discountPercent := 0
	if discountStr != "" {
		discountPercent, err = strconv.Atoi(discountStr)
		if err != nil || discountPercent < 0 || discountPercent > 100 {
			errors["discount_percent"] = "Discount must be between 0 and 100"
		}
	}

	if len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	if category == "" {
		category = "lainnya"
	}
	if description == "" {
		description = ""
	}

	variants := normalizeList(variantsStr)
	customizations := normalizeList(customizationsStr)
	variantsJSON, _ := json.Marshal(variants)
	customizationsJSON, _ := json.Marshal(customizations)

	var photoPath *string
	file, header, err := r.FormFile("photo")
	if err == nil {
		path, err := helper.UploadImage(file, header, "products")
		if err != nil {
			helper.Error(w, err.Error(), nil, http.StatusUnprocessableEntity)
			return
		}
		photoPath = &path
	}

	productID, err := model.CreateProduct(h.DB, name, category, description, price, discountPercent, string(variantsJSON), string(customizationsJSON), ptrStr(photoPath))
	if err != nil {
		helper.Error(w, "Failed to create product", nil, http.StatusInternalServerError)
		return
	}

	product, _ := model.FindProductByID(h.DB, productID)
	helper.Created(w, "Product created successfully", model.FormatProduct(product))
}

func (h *ProductHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid product ID", nil, http.StatusBadRequest)
		return
	}

	existing, err := model.FindProductByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Product not found", nil, http.StatusNotFound)
		return
	}

	if err := r.ParseMultipartForm(10 << 20); err != nil {
		helper.Error(w, "Invalid form data", nil, http.StatusBadRequest)
		return
	}

	name := strings.TrimSpace(r.FormValue("name"))
	category := strings.TrimSpace(r.FormValue("category"))
	description := strings.TrimSpace(r.FormValue("description"))
	priceStr := r.FormValue("price")
	discountStr := r.FormValue("discount_percent")
	variantsStr := r.FormValue("variants")
	customizationsStr := r.FormValue("customizations")

	errors := map[string]string{}
	if name == "" {
		errors["name"] = "Name is required"
	}
	if category != "" && !PRODUCT_CATEGORIES[category] {
		errors["category"] = "Category must be one of: brownies, cake, hampers, lainnya"
	}
	price, err := strconv.Atoi(priceStr)
	if err != nil || price < 0 {
		errors["price"] = "Price must be a non-negative integer"
	}

	discountPercent := 0
	if discountStr != "" {
		discountPercent, err = strconv.Atoi(discountStr)
		if err != nil || discountPercent < 0 || discountPercent > 100 {
			errors["discount_percent"] = "Discount must be between 0 and 100"
		}
	}

	if len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	if category == "" {
		category = "lainnya"
	}

	variants := normalizeList(variantsStr)
	customizations := normalizeList(customizationsStr)
	variantsJSON, _ := json.Marshal(variants)
	customizationsJSON, _ := json.Marshal(customizations)

	photoPath := existing.Photo
	file, header, err := r.FormFile("photo")
	if err == nil {
		path, err := helper.UploadImage(file, header, "products")
		if err != nil {
			helper.Error(w, err.Error(), nil, http.StatusUnprocessableEntity)
			return
		}
		helper.DeleteFile(existing.Photo)
		photoPath = path
	}

	err = model.UpdateProduct(h.DB, id, name, category, description, price, discountPercent, string(variantsJSON), string(customizationsJSON), photoPath)
	if err != nil {
		helper.Error(w, "Failed to update product", nil, http.StatusInternalServerError)
		return
	}

	product, _ := model.FindProductByID(h.DB, id)
	helper.Success(w, "Product updated successfully", model.FormatProduct(product))
}

func (h *ProductHandler) Destroy(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid product ID", nil, http.StatusBadRequest)
		return
	}

	existing, err := model.FindProductByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Product not found", nil, http.StatusNotFound)
		return
	}

	model.DeleteProduct(h.DB, id)
	helper.DeleteFile(existing.Photo)
	helper.Success(w, "Product deleted successfully", nil)
}

func normalizeList(val string) []interface{} {
	if val == "" {
		return []interface{}{}
	}
	var arr []interface{}
	if err := json.Unmarshal([]byte(val), &arr); err != nil {
		return []interface{}{}
	}
	return arr
}

func ptrStr(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

func _() { _ = fmt.Sprintf }
