package model

import (
	"database/sql"
)

type Notification struct {
	ID        int64   `json:"id"`
	UserID    int64   `json:"user_id"`
	Type      string  `json:"type"`
	Title     string  `json:"title"`
	Body      *string `json:"body"`
	Data      *string `json:"data"`
	ReadAt    *string `json:"read_at"`
	CreatedAt string  `json:"created_at"`
}

func CreateNotification(db *sql.DB, userID int64, nType, title string, body *string, data *string) (int64, error) {
	res, err := db.Exec(
		"INSERT INTO notifications (user_id, type, title, body, data) VALUES (?, ?, ?, ?, ?)",
		userID, nType, title, body, data,
	)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func BulkCreateNotifications(db *sql.DB, rows [][5]interface{}) error {
	if len(rows) == 0 {
		return nil
	}
	// Build batch insert
	sqlStr := "INSERT INTO notifications (user_id, type, title, body, data) VALUES "
	args := make([]interface{}, 0, len(rows)*5)
	for i, row := range rows {
		if i > 0 {
			sqlStr += ","
		}
		sqlStr += "(?,?,?,?,?)"
		args = append(args, row[0], row[1], row[2], row[3], row[4])
	}
	_, err := db.Exec(sqlStr, args...)
	return err
}

func NotificationsForUser(db *sql.DB, userID int64, page, perPage int) ([]Notification, error) {
	offset := (page - 1) * perPage
	rows, err := db.Query(
		`SELECT id, type, title, body, data, read_at, created_at
		 FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`,
		userID, perPage, offset,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanNotifications(rows)
}

func CountNotifications(db *sql.DB, userID int64) (int, error) {
	var count int
	err := db.QueryRow("SELECT COUNT(*) FROM notifications WHERE user_id = ?", userID).Scan(&count)
	return count, err
}

func UnreadCountNotifications(db *sql.DB, userID int64) (int, error) {
	var count int
	err := db.QueryRow("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL", userID).Scan(&count)
	return count, err
}

func RecentNotificationsForUser(db *sql.DB, userID int64, since string) ([]Notification, error) {
	rows, err := db.Query(
		`SELECT id, type, title, body, data, created_at
		 FROM notifications WHERE user_id = ? AND created_at > ? ORDER BY created_at ASC LIMIT 50`,
		userID, since,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var notifs []Notification
	for rows.Next() {
		var n Notification
		rows.Scan(&n.ID, &n.Type, &n.Title, &n.Body, &n.Data, &n.CreatedAt)
		notifs = append(notifs, n)
	}
	return notifs, nil
}

func MarkNotificationRead(db *sql.DB, id, userID int64) error {
	_, err := db.Exec("UPDATE notifications SET read_at = NOW() WHERE id = ? AND user_id = ? AND read_at IS NULL", id, userID)
	return err
}

func MarkAllNotificationsRead(db *sql.DB, userID int64) error {
	_, err := db.Exec("UPDATE notifications SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL", userID)
	return err
}

func AdminUserIDs(db *sql.DB) ([]int64, error) {
	rows, err := db.Query("SELECT id FROM users WHERE role = 'admin'")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ids []int64
	for rows.Next() {
		var id int64
		rows.Scan(&id)
		ids = append(ids, id)
	}
	return ids, nil
}

func scanNotifications(rows *sql.Rows) ([]Notification, error) {
	var notifs []Notification
	for rows.Next() {
		var n Notification
		rows.Scan(&n.ID, &n.Type, &n.Title, &n.Body, &n.Data, &n.ReadAt, &n.CreatedAt)
		notifs = append(notifs, n)
	}
	return notifs, nil
}
