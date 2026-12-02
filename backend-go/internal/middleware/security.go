package middleware

import (
	"net/http"
)

// SecurityHeaders sets a sensible set of security response headers on every
// response (including CORS preflight OPTIONS responses since this wraps even
// the outer CORS middleware in main.go).
//
// Headers applied:
//
//	X-Content-Type-Options: nosniff           — stop MIME-type sniffing
//	X-Frame-Options: SAMEORIGIN               — clickjacking protection
//	Referrer-Policy: strict-origin-when-cross-origin
//	X-XSS-Protection: 1; mode=block           — legacy XSS filter (best effort)
//	Permissions-Policy                        — disable unused browser features
//	Cache-Control: no-store                   — keep admin/auth JSON out of caches
func SecurityHeaders() func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			h := w.Header()
			h.Set("X-Content-Type-Options", "nosniff")
			h.Set("X-Frame-Options", "SAMEORIGIN")
			h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
			h.Set("X-XSS-Protection", "1; mode=block")
			h.Set("Permissions-Policy", "geolocation=(), camera=(), microphone=(), payment=()")
			h.Set("Cache-Control", "no-store")
			next.ServeHTTP(w, r)
		})
	}
}
