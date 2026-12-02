package handler

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strings"

	"cake-shop-backend/internal/helper"
	"cake-shop-backend/internal/model"
)

type StoreHandler struct {
	DB *sql.DB
}

type storeSettingInput struct {
	StoreName     *string `json:"store_name"`
	Tagline       *string `json:"tagline"`
	Description   *string `json:"description"`
	Phone         *string `json:"phone"`
	Email         *string `json:"email"`
	Address       *string `json:"address"`
	BusinessHours *string `json:"business_hours"`
}

func (h *StoreHandler) PublicIndex(w http.ResponseWriter, r *http.Request) {
	setting, err := model.GetStoreSetting(h.DB)
	if err != nil {
		helper.Success(w, "Store settings retrieved", map[string]interface{}{})
		return
	}
	helper.Success(w, "Store settings retrieved", model.StoreSettingToMap(setting))
}

func (h *StoreHandler) AdminIndex(w http.ResponseWriter, r *http.Request) {
	setting, err := model.GetStoreSetting(h.DB)
	if err != nil {
		helper.Error(w, "Store settings not found", nil, http.StatusNotFound)
		return
	}
	helper.Success(w, "Store settings retrieved", model.StoreSettingToMap(setting))
}

func (h *StoreHandler) Update(w http.ResponseWriter, r *http.Request) {
	existing, err := model.GetStoreSetting(h.DB)
	if err != nil {
		helper.Error(w, "Store settings not found", nil, http.StatusNotFound)
		return
	}

	err = r.ParseMultipartForm(5 << 20)
	if err != nil {
		if err := r.ParseForm(); err != nil {
			helper.Error(w, "Invalid form data", nil, http.StatusBadRequest)
			return
		}
	}

	str := func(value string) *string {
		if value == "" {
			return nil
		}
		v := strings.TrimSpace(value)
		if v == "" {
			return nil
		}
		return &v
	}

	input := storeSettingInput{
		StoreName:     str(r.FormValue("store_name")),
		Tagline:       str(r.FormValue("tagline")),
		Description:   str(r.FormValue("description")),
		Phone:         str(r.FormValue("phone")),
		Email:         str(r.FormValue("email")),
		Address:       str(r.FormValue("address")),
		BusinessHours: str(r.FormValue("business_hours")),
	}

	if input.StoreName == nil {
		helper.Error(w, "Validation failed", map[string]string{"store_name": "store_name is required"}, http.StatusUnprocessableEntity)
		return
	}

	logoImage := ""
	if existing.LogoImage != nil {
		logoImage = *existing.LogoImage
	}

	file, header, fileErr := r.FormFile("logo_image")
	if fileErr == nil {
		path, err := helper.UploadFile(file, header, "store", helper.MaxProductSize)
		if err != nil {
			helper.Error(w, err.Error(), nil, http.StatusUnprocessableEntity)
			return
		}
		if existing.LogoImage != nil && *existing.LogoImage != "" {
			helper.DeleteFile(*existing.LogoImage)
		}
		logoImage = path
	}

	// Carousel images: retain the ones the admin kept, upload new ones.
	carouselImages := []string{}
	if existing.CarouselImages != "" {
		_ = json.Unmarshal([]byte(existing.CarouselImages), &carouselImages)
	}
	if keepRaw := r.FormValue("carousel_keep"); keepRaw != "" {
		var keep []string
		if err := json.Unmarshal([]byte(keepRaw), &keep); err == nil {
			keepSet := map[string]bool{}
			for _, k := range keep {
				if k != "" {
					keepSet[k] = true
				}
			}
			// delete removed images from storage
			for _, old := range carouselImages {
				if old != "" && !keepSet[old] {
					helper.DeleteFile(old)
				}
			}
			carouselImages = make([]string, 0, len(keep))
			for _, k := range keep {
				if k != "" {
					carouselImages = append(carouselImages, k)
				}
			}
		}
	}
	if r.MultipartForm != nil {
		for _, fh := range r.MultipartForm.File["carousel_image"] {
			file, err := fh.Open()
			if err != nil {
				continue
			}
			path, err := helper.UploadImage(file, fh, "carousel")
			if err != nil {
				helper.Error(w, err.Error(), nil, http.StatusUnprocessableEntity)
				return
			}
			carouselImages = append(carouselImages, path)
		}
	}
	carouselJSON := ""
	if len(carouselImages) > 0 {
		b, _ := json.Marshal(carouselImages)
		carouselJSON = string(b)
	}

	applyString := func(ptr *string, fallback string) string {
		if ptr != nil {
			return *ptr
		}
		return fallback
	}

	s := &model.StoreSetting{
		ID:            existing.ID,
		StoreName:     applyString(input.StoreName, existing.StoreName),
		Tagline:       applyString(input.Tagline, existing.Tagline),
		Description:   applyString(input.Description, existing.Description),
		Phone:         applyString(input.Phone, existing.Phone),
		Email:         applyString(input.Email, existing.Email),
		Address:       applyString(input.Address, existing.Address),
		BusinessHours: applyString(input.BusinessHours, existing.BusinessHours),
	}

	var logoPtr *string
	if logoImage != "" {
		logoPtr = &logoImage
	}
	s.LogoImage = logoPtr
	s.CarouselImages = carouselJSON

	if err := model.UpdateStoreSetting(h.DB, s); err != nil {
		helper.Error(w, "Failed to update store settings", nil, http.StatusInternalServerError)
		return
	}

	updated, _ := model.GetStoreSetting(h.DB)
	helper.Success(w, "Store settings updated successfully", model.StoreSettingToMap(updated))
}
