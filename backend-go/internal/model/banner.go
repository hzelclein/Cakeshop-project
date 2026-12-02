package model

import (
	"database/sql"
)

type Banner struct {
	ID        int64  `json:"id"`
	Title     string `json:"title"`
	Subtitle  string `json:"subtitle"`
	Image     string `json:"image"`
	Link      string `json:"link"`
	SortOrder int    `json:"sort_order"`
	IsActive  bool   `json:"is_active"`
}

func ActiveBanners(db *sql.DB) ([]Banner, error) {
	rows, err := db.Query(
		`SELECT id, COALESCE(title,''), COALESCE(subtitle,''), image, COALESCE(link,''), sort_order, is_active
		 FROM banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanBanners(rows)
}

func AllBanners(db *sql.DB) ([]Banner, error) {
	rows, err := db.Query(
		`SELECT id, COALESCE(title,''), COALESCE(subtitle,''), image, COALESCE(link,''), sort_order, is_active
		 FROM banners ORDER BY sort_order ASC, id ASC`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanBanners(rows)
}

func FindBannerByID(db *sql.DB, id int64) (*Banner, error) {
	b := &Banner{}
	err := db.QueryRow(
		`SELECT id, COALESCE(title,''), COALESCE(subtitle,''), image, COALESCE(link,''), sort_order, is_active
		 FROM banners WHERE id = ? LIMIT 1`, id,
	).Scan(&b.ID, &b.Title, &b.Subtitle, &b.Image, &b.Link, &b.SortOrder, &b.IsActive)
	if err != nil {
		return nil, err
	}
	return b, nil
}

func CreateBanner(db *sql.DB, title, subtitle, image, link string, sortOrder int, isActive bool) (int64, error) {
	res, err := db.Exec(
		"INSERT INTO banners (title, subtitle, image, link, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?)",
		title, subtitle, image, link, sortOrder, isActive,
	)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func UpdateBanner(db *sql.DB, id int64, title, subtitle, image, link string, sortOrder int, isActive bool) error {
	_, err := db.Exec(
		"UPDATE banners SET title=?, subtitle=?, image=?, link=?, sort_order=?, is_active=? WHERE id=?",
		title, subtitle, image, link, sortOrder, isActive, id,
	)
	return err
}

func DeleteBanner(db *sql.DB, id int64) error {
	_, err := db.Exec("DELETE FROM banners WHERE id = ?", id)
	return err
}

func scanBanners(rows *sql.Rows) ([]Banner, error) {
	var banners []Banner
	for rows.Next() {
		var b Banner
		rows.Scan(&b.ID, &b.Title, &b.Subtitle, &b.Image, &b.Link, &b.SortOrder, &b.IsActive)
		banners = append(banners, b)
	}
	return banners, nil
}

func FormatBanner(b *Banner) map[string]interface{} {
	return map[string]interface{}{
		"id":         b.ID,
		"title":      b.Title,
		"subtitle":   b.Subtitle,
		"image":      b.Image,
		"link":       b.Link,
		"sort_order": b.SortOrder,
		"is_active":  b.IsActive,
	}
}

func FormatBanners(banners []Banner) []map[string]interface{} {
	result := make([]map[string]interface{}, len(banners))
	for i, b := range banners {
		result[i] = FormatBanner(&b)
	}
	return result
}
