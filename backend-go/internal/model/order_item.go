package model

import (
	"database/sql"
	"encoding/json"
	"strings"
)

type OrderItem struct {
	ID            int64   `json:"id"`
	OrderID       int64   `json:"order_id"`
	ProductID     int64   `json:"product_id"`
	ProductName   string  `json:"product_name"`
	Variant       *string `json:"variant"`
	Customization *string `json:"customization"`
	Quantity      int     `json:"quantity"`
	UnitPrice     int     `json:"unit_price"`
	Subtotal      int     `json:"subtotal"`
}

func CreateOrderItem(db Executer, item *OrderItem) error {
	_, err := db.Exec(
		`INSERT INTO order_items (order_id, product_id, product_name, variant, customization, quantity, unit_price, subtotal)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		item.OrderID, item.ProductID, item.ProductName, item.Variant, item.Customization,
		item.Quantity, item.UnitPrice, item.Subtotal,
	)
	return err
}

func OrderItemsForOrder(db *sql.DB, orderID int64) ([]OrderItem, error) {
	rows, err := db.Query(
		`SELECT id, order_id, product_id, product_name, COALESCE(variant,'null'), COALESCE(customization,'null'),
			quantity, unit_price, subtotal
		 FROM order_items WHERE order_id = ? ORDER BY id ASC`, orderID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanOrderItems(rows)
}

func OrderItemsForOrders(db *sql.DB, orderIDs []int64) ([]OrderItem, error) {
	if len(orderIDs) == 0 {
		return []OrderItem{}, nil
	}
	placeholders := make([]string, len(orderIDs))
	args := make([]interface{}, len(orderIDs))
	for i, id := range orderIDs {
		placeholders[i] = "?"
		args[i] = id
	}
	rows, err := db.Query(
		`SELECT id, order_id, product_id, product_name, COALESCE(variant,'null'), COALESCE(customization,'null'),
			quantity, unit_price, subtotal
		 FROM order_items WHERE order_id IN (`+strings.Join(placeholders, ",")+`) ORDER BY order_id ASC, id ASC`, args...,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanOrderItems(rows)
}

func DeleteOrderItemsForOrder(db Executer, orderID int64) error {
	_, err := db.Exec("DELETE FROM order_items WHERE order_id = ?", orderID)
	return err
}

func scanOrderItems(rows *sql.Rows) ([]OrderItem, error) {
	var items []OrderItem
	for rows.Next() {
		var i OrderItem
		rows.Scan(&i.ID, &i.OrderID, &i.ProductID, &i.ProductName, &i.Variant, &i.Customization,
			&i.Quantity, &i.UnitPrice, &i.Subtotal)
		items = append(items, i)
	}
	return items, nil
}

// decodeVariantString converts the variant column back to a plain string.
// The column is stored as a JSON-encoded string (e.g. `"Chocolate"`), and the
// COALESCE query helper uses the `null` sentinel when the variant is unset.
// Decoding prevents the frontend from ever seeing literal quotes or "null".
func decodeVariantString(s string) string {
	if s == "" || s == "null" {
		return ""
	}
	var out string
	if err := json.Unmarshal([]byte(s), &out); err == nil {
		return out
	}
	return s
}

func OrderItemToMap(i *OrderItem) map[string]interface{} {
	variant := ""
	if i.Variant != nil {
		variant = decodeVariantString(*i.Variant)
	}
	customization := ""
	if i.Customization != nil {
		customization = *i.Customization
	}
	return map[string]interface{}{
		"id":            i.ID,
		"order_id":      i.OrderID,
		"product_id":    i.ProductID,
		"product_name":  i.ProductName,
		"variant":       variant,
		"customization": jsonList(customization),
		"quantity":      i.Quantity,
		"unit_price":    i.UnitPrice,
		"subtotal":      i.Subtotal,
	}
}
