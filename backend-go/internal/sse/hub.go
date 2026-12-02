package sse

import (
	"encoding/json"
	"log"
	"sync"
	"time"
)

type Event struct {
	Type    string      `json:"type"`
	Payload interface{} `json:"payload"`
}

type Client struct {
	UserID int64
	Events chan []byte
	Done   chan struct{}
}

type Hub struct {
	mu      sync.RWMutex
	clients map[int64][]*Client
}

var DefaultHub = &Hub{
	clients: make(map[int64][]*Client),
}

func (h *Hub) Register(client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.clients[client.UserID] = append(h.clients[client.UserID], client)
}

func (h *Hub) Unregister(client *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	clients := h.clients[client.UserID]
	for i, c := range clients {
		if c == client {
			h.clients[client.UserID] = append(clients[:i], clients[i+1:]...)
			break
		}
	}
	if len(h.clients[client.UserID]) == 0 {
		delete(h.clients, client.UserID)
	}
	close(client.Done)
}

func (h *Hub) BroadcastToUser(userID int64, eventType string, data interface{}) {
	payload, err := json.Marshal(data)
	if err != nil {
		log.Printf("SSE marshal error: %v", err)
		return
	}
	eventBytes := []byte("event: " + eventType + "\ndata: " + string(payload) + "\n\n")

	h.mu.RLock()
	clients := h.clients[userID]
	h.mu.RUnlock()

	for _, client := range clients {
		select {
		case client.Events <- eventBytes:
		default:
			// client too slow, skip
		}
	}
}

func (h *Hub) BroadcastToAdmins(eventType string, data interface{}) {
	payload, err := json.Marshal(data)
	if err != nil {
		log.Printf("SSE marshal error: %v", err)
		return
	}
	eventBytes := []byte("event: " + eventType + "\ndata: " + string(payload) + "\n\n")

	h.mu.RLock()
	defer h.mu.RUnlock()
	for _, clients := range h.clients {
		for _, client := range clients {
			select {
			case client.Events <- eventBytes:
			default:
			}
		}
	}
}

func (h *Hub) SendHeartbeat(userID int64) {
	h.mu.RLock()
	clients := h.clients[userID]
	h.mu.RUnlock()

	heartbeat := []byte(": heartbeat\n\n")
	for _, client := range clients {
		select {
		case client.Events <- heartbeat:
		default:
		}
	}
}

func (h *Hub) OnlineCount() int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	count := 0
	for _, clients := range h.clients {
		count += len(clients)
	}
	return count
}

func (h *Hub) Cleanup() {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	for range ticker.C {
		h.mu.Lock()
		for userID, clients := range h.clients {
			alive := clients[:0]
			for _, client := range clients {
				select {
				case <-client.Done:
				default:
					alive = append(alive, client)
				}
			}
			if len(alive) == 0 {
				delete(h.clients, userID)
			} else {
				h.clients[userID] = alive
			}
		}
		h.mu.Unlock()
	}
}
