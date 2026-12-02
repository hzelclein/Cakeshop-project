package helper

import (
	"database/sql"
	"encoding/json"
	"log"

	"cake-shop-backend/internal/model"
)

func NotifyAdmins(db *sql.DB, nType, title string, body *string, data map[string]interface{}) {
	adminIDs, err := model.AdminUserIDs(db)
	if err != nil || len(adminIDs) == 0 {
		return
	}

	var dataStr *string
	if data != nil {
		b, _ := json.Marshal(data)
		s := string(b)
		dataStr = &s
	}

	var bodyStr *string
	if body != nil {
		bodyStr = body
	}

	rows := make([][5]interface{}, 0, len(adminIDs))
	for _, adminID := range adminIDs {
		rows = append(rows, [5]interface{}{adminID, nType, title, bodyStr, dataStr})
	}
	model.BulkCreateNotifications(db, rows)
}

func NotifyUser(db *sql.DB, userID int64, nType, title string, body *string, data map[string]interface{}) {
	var dataStr *string
	if data != nil {
		b, _ := json.Marshal(data)
		s := string(b)
		dataStr = &s
	}

	var bodyStr *string
	if body != nil {
		bodyStr = body
	}

	_, err := model.CreateNotification(db, userID, nType, title, bodyStr, dataStr)
	if err != nil {
		log.Printf("Failed to create notification: %v", err)
	}
}
