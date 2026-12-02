package model

import (
	"database/sql"
	"time"
)

type StoreSetting struct {
	ID             int64     `json:"id"`
	StoreName      string    `json:"store_name"`
	Tagline        string    `json:"tagline"`
	Description    string    `json:"description"`
	Phone          string    `json:"phone"`
	Email          string    `json:"email"`
	Address        string    `json:"address"`
	BusinessHours  string    `json:"business_hours"`
	LogoImage      *string   `json:"logo_image"`
	CarouselImages string    `json:"-"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

func GetStoreSetting(db *sql.DB) (*StoreSetting, error) {
	s := &StoreSetting{}
	err := db.QueryRow(
		`SELECT id, store_name, tagline, description, phone, email, address, business_hours, logo_image, COALESCE(carousel_images, ''), created_at, updated_at
		 FROM store_settings ORDER BY id LIMIT 1`,
	).Scan(&s.ID, &s.StoreName, &s.Tagline, &s.Description, &s.Phone, &s.Email, &s.Address, &s.BusinessHours,
		&s.LogoImage, &s.CarouselImages, &s.CreatedAt, &s.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return s, nil
}

func UpdateStoreSetting(db Executer, s *StoreSetting) error {
	_, err := db.Exec(
		`UPDATE store_settings SET store_name=?, tagline=?, description=?, phone=?, email=?, address=?, business_hours=?, logo_image=?, carousel_images=? WHERE id=?`,
		s.StoreName, s.Tagline, s.Description, s.Phone, s.Email, s.Address, s.BusinessHours, s.LogoImage, s.CarouselImages, s.ID,
	)
	return err
}

// StoreSettingToMap returns a JSON-friendly representation with carousel_images as an array.
func StoreSettingToMap(s *StoreSetting) map[string]interface{} {
	logo := ""
	if s.LogoImage != nil {
		logo = *s.LogoImage
	}
	return map[string]interface{}{
		"id":               s.ID,
		"store_name":       s.StoreName,
		"tagline":          s.Tagline,
		"description":      s.Description,
		"phone":            s.Phone,
		"email":            s.Email,
		"address":          s.Address,
		"business_hours":   s.BusinessHours,
		"logo_image":       logo,
		"carousel_images":  jsonList(s.CarouselImages),
		"created_at":       s.CreatedAt,
		"updated_at":       s.UpdatedAt,
	}
}
