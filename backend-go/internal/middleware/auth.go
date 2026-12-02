package middleware

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"fmt"
	"net/http"
	"strings"
	"time"
)

type contextKey string

const UserKey contextKey = "user"

type AuthUser struct {
	ID        int64
	Name      string
	Email     string
	Phone     string
	Address   string
	Role      string
	Provider  string
	CreatedAt time.Time
}

func Auth(db *sql.DB) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			var rawToken string

			// Bearer token header
			auth := r.Header.Get("Authorization")
			if strings.HasPrefix(auth, "Bearer ") {
				rawToken = strings.TrimPrefix(auth, "Bearer ")
			}

			// Cookie fallback
			if rawToken == "" {
				if cookie, err := r.Cookie("auth_token"); err == nil {
					rawToken = cookie.Value
				}
			}

			if rawToken == "" {
				http.Error(w, `{"success":false,"message":"Authentication required","errors":{"auth":"unauthenticated"}}`, http.StatusUnauthorized)
				return
			}

			hash := sha256.Sum256([]byte(rawToken))
			hashHex := fmt.Sprintf("%x", hash)

			var userID int64
			var expiresAt time.Time
			err := db.QueryRow("SELECT user_id, expires_at FROM auth_tokens WHERE token_hash = ?", hashHex).Scan(&userID, &expiresAt)
			if err != nil {
				http.Error(w, `{"success":false,"message":"Invalid token","errors":{"auth":"invalid_token"}}`, http.StatusUnauthorized)
				return
			}
			if time.Now().After(expiresAt) {
				db.Exec("DELETE FROM auth_tokens WHERE token_hash = ?", hashHex)
				http.Error(w, `{"success":false,"message":"Token expired","errors":{"auth":"token_expired"}}`, http.StatusUnauthorized)
				return
			}

			var user AuthUser
			err = db.QueryRow("SELECT id, name, email, COALESCE(phone,''), COALESCE(address,''), role, provider, created_at FROM users WHERE id = ?", userID).
				Scan(&user.ID, &user.Name, &user.Email, &user.Phone, &user.Address, &user.Role, &user.Provider, &user.CreatedAt)
			if err != nil {
				http.Error(w, `{"success":false,"message":"User not found","errors":{"auth":"user_not_found"}}`, http.StatusUnauthorized)
				return
			}

			ctx := context.WithValue(r.Context(), UserKey, &user)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func OptionalAuth(db *sql.DB) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			var rawToken string

			auth := r.Header.Get("Authorization")
			if strings.HasPrefix(auth, "Bearer ") {
				rawToken = strings.TrimPrefix(auth, "Bearer ")
			}
			if rawToken == "" {
				if cookie, err := r.Cookie("auth_token"); err == nil {
					rawToken = cookie.Value
				}
			}

			if rawToken != "" {
				hash := sha256.Sum256([]byte(rawToken))
				hashHex := fmt.Sprintf("%x", hash)

				var userID int64
				var expiresAt time.Time
				err := db.QueryRow("SELECT user_id, expires_at FROM auth_tokens WHERE token_hash = ?", hashHex).Scan(&userID, &expiresAt)
				if err == nil && time.Now().Before(expiresAt) {
					var user AuthUser
					err = db.QueryRow("SELECT id, name, email, COALESCE(phone,''), COALESCE(address,''), role, provider, created_at FROM users WHERE id = ?", userID).
						Scan(&user.ID, &user.Name, &user.Email, &user.Phone, &user.Address, &user.Role, &user.Provider, &user.CreatedAt)
					if err == nil {
						ctx := context.WithValue(r.Context(), UserKey, &user)
						next.ServeHTTP(w, r.WithContext(ctx))
						return
					}
				}
			}
			next.ServeHTTP(w, r)
		})
	}
}

func GetUser(r *http.Request) *AuthUser {
	if u, ok := r.Context().Value(UserKey).(*AuthUser); ok {
		return u
	}
	return nil
}
