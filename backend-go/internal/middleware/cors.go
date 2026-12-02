package middleware

import (
	"net"
	"net/http"
	"net/url"
	"strings"
)

func CORS(allowedOrigins []string, allowPrivateLAN bool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			origin := r.Header.Get("Origin")
			allowed := originAllowed(origin, allowedOrigins, allowPrivateLAN)
			if allowed && origin != "" {
				w.Header().Set("Access-Control-Allow-Origin", origin)
				w.Header().Set("Access-Control-Allow-Credentials", "true")
				w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
				w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-CSRF-Token")
				w.Header().Set("Access-Control-Expose-Headers", "Content-Length")
				w.Header().Set("Access-Control-Max-Age", "86400")
			}
			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusNoContent)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

// originAllowed returns true when the origin is on the explicit allowlist or,
// if allowPrivateLAN is enabled, when it is a loopback/private LAN origin.
// Public origins are never accepted through the private-LAN path, so the
// backend is not opened up to the whole internet.
func originAllowed(origin string, allowedOrigins []string, allowPrivateLAN bool) bool {
	if origin == "" {
		return false
	}
	for _, o := range allowedOrigins {
		if strings.EqualFold(o, origin) {
			return true
		}
	}
	return allowPrivateLAN && isPrivateOrigin(origin)
}

// isPrivateOrigin reports whether the origin host is localhost, a loopback
// address, or a private RFC1918/ULA LAN address.
func isPrivateOrigin(origin string) bool {
	u, err := url.Parse(origin)
	if err != nil {
		return false
	}
	if u.Scheme != "http" && u.Scheme != "https" {
		return false
	}
	host := u.Hostname()

	if strings.EqualFold(host, "localhost") {
		return true
	}

	ip := net.ParseIP(host)
	if ip == nil {
		return false
	}
	return ip.IsLoopback() || ip.IsPrivate()
}
