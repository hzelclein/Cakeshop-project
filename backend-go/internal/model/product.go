package model

import (
	"database/sql"
	"encoding/json"
	"math"
	"strings"
)

type Product struct {
	ID              int64  `json:"id"`
	Name            string `json:"name"`
	Category        string `json:"category"`
	Description     string `json:"description"`
	Price           int    `json:"price"`
	DiscountPercent int    `json:"discount_percent"`
	Variants        string `json:"variants"`
	Customizations  string `json:"customizations"`
	Photo           string `json:"photo"`
}

func AllProducts(db *sql.DB, search, category string, minPrice, maxPrice *int, sort string) ([]Product, error) {
	where := []string{}
	args := []interface{}{}

	if search != "" {
		where = append(where, "name LIKE ?")
		args = append(args, "%"+search+"%")
	}
	if category != "" {
		where = append(where, "category = ?")
		args = append(args, category)
	}
	if minPrice != nil {
		where = append(where, "price >= ?")
		args = append(args, *minPrice)
	}
	if maxPrice != nil {
		where = append(where, "price <= ?")
		args = append(args, *maxPrice)
	}

	orderBy := "id DESC"
	if sort == "price_asc" {
		orderBy = "price ASC, id DESC"
	} else if sort == "price_desc" {
		orderBy = "price DESC, id DESC"
	} else if sort == "name_asc" {
		orderBy = "name ASC"
	}

	sqlStr := "SELECT id, name, category, COALESCE(description,''), price, discount_percent, COALESCE(variants,'[]'), COALESCE(customizations,'[]'), COALESCE(photo,'') FROM products"
	if len(where) > 0 {
		sqlStr += " WHERE " + strings.Join(where, " AND ")
	}
	sqlStr += " ORDER BY " + orderBy

	rows, err := db.Query(sqlStr, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []Product
	for rows.Next() {
		var p Product
		rows.Scan(&p.ID, &p.Name, &p.Category, &p.Description, &p.Price, &p.DiscountPercent, &p.Variants, &p.Customizations, &p.Photo)
		products = append(products, p)
	}
	return products, nil
}

func FindProductByID(db *sql.DB, id int64) (*Product, error) {
	p := &Product{}
	err := db.QueryRow(
		"SELECT id, name, category, COALESCE(description,''), price, discount_percent, COALESCE(variants,'[]'), COALESCE(customizations,'[]'), COALESCE(photo,'') FROM products WHERE id = ? LIMIT 1",
		id,
	).Scan(&p.ID, &p.Name, &p.Category, &p.Description, &p.Price, &p.DiscountPercent, &p.Variants, &p.Customizations, &p.Photo)
	if err != nil {
		return nil, err
	}
	return p, nil
}

func CreateProduct(db *sql.DB, name, category, description string, price, discountPercent int, variants, customizations, photo string) (int64, error) {
	res, err := db.Exec(
		"INSERT INTO products (name, category, description, price, discount_percent, variants, customizations, photo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
		name, category, description, price, discountPercent, variants, customizations, photo,
	)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func UpdateProduct(db *sql.DB, id int64, name, category, description string, price, discountPercent int, variants, customizations, photo string) error {
	_, err := db.Exec(
		"UPDATE products SET name=?, category=?, description=?, price=?, discount_percent=?, variants=?, customizations=?, photo=? WHERE id=?",
		name, category, description, price, discountPercent, variants, customizations, photo, id,
	)
	return err
}

func DeleteProduct(db *sql.DB, id int64) error {
	_, err := db.Exec("DELETE FROM products WHERE id = ?", id)
	return err
}

func CountProducts(db *sql.DB) (int, error) {
	var count int
	err := db.QueryRow("SELECT COUNT(*) FROM products").Scan(&count)
	return count, err
}

func formatProduct(p *Product) map[string]interface{} {
	return map[string]interface{}{
		"id":                p.ID,
		"name":              p.Name,
		"category":          p.Category,
		"description":       p.Description,
		"price":             p.Price,
		"discount_percent":  p.DiscountPercent,
		"discounted_price":  discountPrice(p.Price, p.DiscountPercent),
		"variants":          jsonList(p.Variants),
		"customizations":    jsonList(p.Customizations),
		"photo":             p.Photo,
	}
}

// DiscountPrice computes the effective price after a percentage discount.
func DiscountPrice(price, discountPercent int) int {
	return discountPrice(price, discountPercent)
}

func discountPrice(price, discountPercent int) int {
	if discountPercent <= 0 {
		return price
	}
	if discountPercent > 100 {
		discountPercent = 100
	}
	return int(math.Round(float64(price) * float64(100-discountPercent) / 100.0))
}

func jsonList(s string) []string {
	var out []string
	s = strings.TrimSpace(s)
	if s == "" {
		return out
	}
	if err := json.Unmarshal([]byte(s), &out); err != nil {
		return nil
	}
	return out
}

func FormatProducts(products []Product) []map[string]interface{} {
	result := make([]map[string]interface{}, len(products))
	for i, p := range products {
		result[i] = formatProduct(&p)
	}
	return result
}

func FormatProduct(p *Product) map[string]interface{} {
	return formatProduct(p)
}


