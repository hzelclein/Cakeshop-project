package handler

import (
	"database/sql"
	"net/http"
	"strconv"
	"strings"

	"cake-shop-backend/internal/helper"
	"cake-shop-backend/internal/model"
)

type BannerHandler struct {
	DB *sql.DB
}

func (h *BannerHandler) PublicIndex(w http.ResponseWriter, r *http.Request) {
	banners, err := model.ActiveBanners(h.DB)
	if err != nil {
		helper.Error(w, "Failed to fetch banners", nil, http.StatusInternalServerError)
		return
	}
	helper.SuccessList(w, "Banners retrieved successfully", model.FormatBanners(banners))
}

func (h *BannerHandler) AdminIndex(w http.ResponseWriter, r *http.Request) {
	banners, err := model.AllBanners(h.DB)
	if err != nil {
		helper.Error(w, "Failed to fetch banners", nil, http.StatusInternalServerError)
		return
	}
	helper.SuccessList(w, "Banners retrieved successfully", model.FormatBanners(banners))
}

func (h *BannerHandler) Store(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(15 << 20); err != nil {
		helper.Error(w, "Invalid form data", nil, http.StatusBadRequest)
		return
	}

	title := strings.TrimSpace(r.FormValue("title"))
	subtitle := strings.TrimSpace(r.FormValue("subtitle"))
	link := strings.TrimSpace(r.FormValue("link"))
	isActive := r.FormValue("is_active") != "0" && r.FormValue("is_active") != "false"
	sortOrder := 0
	if v := r.FormValue("sort_order"); v != "" {
		sortOrder, _ = strconv.Atoi(v)
	}

	errors := map[string]string{}
	file, header, err := r.FormFile("image")
	if err != nil {
		errors["image"] = "Banner image is required"
	}

	if len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	imagePath, err := helper.UploadImage(file, header, "banners")
	if err != nil {
		helper.Error(w, err.Error(), nil, http.StatusUnprocessableEntity)
		return
	}

	bannerID, err := model.CreateBanner(h.DB, title, subtitle, imagePath, link, sortOrder, isActive)
	if err != nil {
		helper.Error(w, "Failed to create banner", nil, http.StatusInternalServerError)
		return
	}

	banner, _ := model.FindBannerByID(h.DB, bannerID)
	helper.Created(w, "Banner created successfully", model.FormatBanner(banner))
}

func (h *BannerHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid banner ID", nil, http.StatusBadRequest)
		return
	}

	existing, err := model.FindBannerByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Banner not found", nil, http.StatusNotFound)
		return
	}

	if err := r.ParseMultipartForm(15 << 20); err != nil {
		helper.Error(w, "Invalid form data", nil, http.StatusBadRequest)
		return
	}

	title := strings.TrimSpace(r.FormValue("title"))
	subtitle := strings.TrimSpace(r.FormValue("subtitle"))
	link := strings.TrimSpace(r.FormValue("link"))
	isActive := r.FormValue("is_active") != "0" && r.FormValue("is_active") != "false"
	sortOrder := 0
	if v := r.FormValue("sort_order"); v != "" {
		sortOrder, _ = strconv.Atoi(v)
	}

	imagePath := existing.Image
	file, header, err := r.FormFile("image")
	if err == nil {
		path, err := helper.UploadImage(file, header, "banners")
		if err != nil {
			helper.Error(w, err.Error(), nil, http.StatusUnprocessableEntity)
			return
		}
		helper.DeleteFile(existing.Image)
		imagePath = path
	}

	err = model.UpdateBanner(h.DB, id, title, subtitle, imagePath, link, sortOrder, isActive)
	if err != nil {
		helper.Error(w, "Failed to update banner", nil, http.StatusInternalServerError)
		return
	}

	banner, _ := model.FindBannerByID(h.DB, id)
	helper.Success(w, "Banner updated successfully", model.FormatBanner(banner))
}

func (h *BannerHandler) Destroy(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid banner ID", nil, http.StatusBadRequest)
		return
	}

	existing, err := model.FindBannerByID(h.DB, id)
	if err != nil {
		helper.Error(w, "Banner not found", nil, http.StatusNotFound)
		return
	}

	model.DeleteBanner(h.DB, id)
	helper.DeleteFile(existing.Image)
	helper.Success(w, "Banner deleted successfully", nil)
}
