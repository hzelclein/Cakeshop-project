package handler

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"cake-shop-backend/internal/helper"
	"cake-shop-backend/internal/middleware"
	"cake-shop-backend/internal/model"
	"cake-shop-backend/internal/sse"
)

type NotificationHandler struct {
	DB *sql.DB
}

func (h *NotificationHandler) Stream(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	if user == nil {
		helper.Error(w, "Unauthenticated", nil, http.StatusUnauthorized)
		return
	}

	flusher, ok := w.(http.Flusher)
	if !ok {
		helper.Error(w, "Streaming not supported", nil, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")

	fmt.Fprintf(w, "retry: 5000\n\n")
	flusher.Flush()

	client := &sse.Client{
		UserID: user.ID,
		Events: make(chan []byte, 64),
		Done:   make(chan struct{}),
	}
	sse.DefaultHub.Register(client)
	defer sse.DefaultHub.Unregister(client)

	lastSeen := time.Now().Format("2006-01-02 15:04:05")
	lastHeartbeat := time.Now()

	ticker := time.NewTicker(2 * time.Second)
	defer ticker.Stop()

	heartbeatTicker := time.NewTicker(25 * time.Second)
	defer heartbeatTicker.Stop()

	for {
		select {
		case <-r.Context().Done():
			return
		case <-client.Done:
			return
		case eventBytes := <-client.Events:
			w.Write(eventBytes)
			flusher.Flush()
		case <-ticker.C:
			rows, _ := model.RecentNotificationsForUser(h.DB, user.ID, lastSeen)
			for _, n := range rows {
				if n.CreatedAt > lastSeen {
					lastSeen = n.CreatedAt
				}
				payload, _ := json.Marshal(map[string]interface{}{
					"id":         n.ID,
					"type":       n.Type,
					"title":      n.Title,
					"body":       n.Body,
					"data":       n.Data,
					"created_at": n.CreatedAt,
				})
				fmt.Fprintf(w, "event: %s\ndata: %s\n\n", n.Type, string(payload))

				if n.Type == "new_order" || n.Type == "proof_uploaded" {
					dashPayload, _ := json.Marshal(map[string]interface{}{"type": "dashboard_update"})
					fmt.Fprintf(w, "event: dashboard_update\ndata: %s\n\n", string(dashPayload))
				}
			}
			if len(rows) > 0 {
				flusher.Flush()
			}
		case <-heartbeatTicker.C:
			if time.Since(lastHeartbeat) >= 25*time.Second {
				fmt.Fprintf(w, ": heartbeat\n\n")
				flusher.Flush()
				lastHeartbeat = time.Now()
			}
		}
	}
}

func (h *NotificationHandler) Index(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	if user == nil {
		helper.Error(w, "Unauthenticated", nil, http.StatusUnauthorized)
		return
	}

	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if page < 1 {
		page = 1
	}
	perPage, _ := strconv.Atoi(r.URL.Query().Get("per_page"))
	if perPage < 1 || perPage > 50 {
		perPage = 20
	}

	notifications, _ := model.NotificationsForUser(h.DB, user.ID, page, perPage)
	total, _ := model.CountNotifications(h.DB, user.ID)
	unreadCount, _ := model.UnreadCountNotifications(h.DB, user.ID)

	result := make([]map[string]interface{}, len(notifications))
	for i, n := range notifications {
		var data interface{}
		if n.Data != nil {
			json.Unmarshal([]byte(*n.Data), &data)
		}
		result[i] = map[string]interface{}{
			"id":         n.ID,
			"type":       n.Type,
			"title":      n.Title,
			"body":       n.Body,
			"data":       data,
			"read_at":    n.ReadAt,
			"created_at": n.CreatedAt,
		}
	}

	helper.Success(w, "Notifications retrieved successfully", map[string]interface{}{
		"notifications": result,
		"total":         total,
		"page":          page,
		"per_page":      perPage,
		"unread_count":  unreadCount,
	})
}

func (h *NotificationHandler) UnreadCount(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	if user == nil {
		helper.Error(w, "Unauthenticated", nil, http.StatusUnauthorized)
		return
	}

	count, _ := model.UnreadCountNotifications(h.DB, user.ID)
	helper.Success(w, "Unread count retrieved", map[string]interface{}{
		"unread_count": count,
	})
}

func (h *NotificationHandler) MarkRead(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	if user == nil {
		helper.Error(w, "Unauthenticated", nil, http.StatusUnauthorized)
		return
	}

	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		helper.Error(w, "Invalid notification ID", nil, http.StatusBadRequest)
		return
	}

	model.MarkNotificationRead(h.DB, id, user.ID)
	count, _ := model.UnreadCountNotifications(h.DB, user.ID)

	helper.Success(w, "Notification marked as read", map[string]interface{}{
		"unread_count": count,
	})
}

func (h *NotificationHandler) MarkAllRead(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	if user == nil {
		helper.Error(w, "Unauthenticated", nil, http.StatusUnauthorized)
		return
	}

	model.MarkAllNotificationsRead(h.DB, user.ID)

	helper.Success(w, "All notifications marked as read", map[string]interface{}{
		"unread_count": 0,
	})
}
