package middleware

import (
	"fmt"
	"net/http"
	"strings"

	"cake-shop-backend/internal/helper"
)

func csrfReject(w http.ResponseWriter, message, code string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusForbidden)
	w.Write([]byte(fmt.Sprintf(`{"success":false,"message":%q,"errors":{"csrf":%q}}`, message, code)))
}

func CSRF(appKey string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			method := strings.ToUpper(r.Method)
			if method == "GET" || method == "HEAD" || method == "OPTIONS" {
				next.ServeHTTP(w, r)
				return
			}

			token := r.Header.Get("X-CSRF-Token")
			if token == "" {
				csrfReject(w, "CSRF token missing", "token_missing")
				return
			}

			if !helper.ValidateCSRF(token, appKey) {
				csrfReject(w, "CSRF token mismatch", "token_mismatch")
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}

func CSRFToken(appKey string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := GetUser(r)
		userID := "0"
		if user != nil {
			userID = fmt.Sprintf("%d", user.ID)
		}
		token := helper.GenerateCSRFWithUser(userID, appKey)
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"success":true,"message":"CSRF token generated","data":{"csrf_token":"` + token + `"}}`))
	}
}
