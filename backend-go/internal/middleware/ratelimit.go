package middleware

import (
	"net"
	"net/http"
	"strings"
	"sync"
	"time"

	"cake-shop-backend/internal/helper"
)

type rateLimitEntry struct {
	Timestamps []int64
}

var (
	rateLimitCache = make(map[string]*rateLimitEntry)
	rateLimitMu    sync.Mutex
)

// RateLimit returns a middleware that rate-limits requests per client IP
// using an in-memory sliding window. No state is ever persisted to disk.
func RateLimit(globalMax, globalWindow, authMax, authWindow int) func(http.Handler) http.Handler {
	go rateLimitCleanup(globalWindow, authWindow)

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			max := globalMax
			window := globalWindow
			if strings.HasPrefix(r.URL.Path, "/api/register") || strings.HasPrefix(r.URL.Path, "/api/login") {
				max = authMax
				window = authWindow
			}

			key := clientIP(r)
			now := time.Now().Unix()

			rateLimitMu.Lock()
			entry, exists := rateLimitCache[key]
			if !exists {
				entry = &rateLimitEntry{}
				rateLimitCache[key] = entry
			}

			cutoff := now - int64(window)
			valid := make([]int64, 0, len(entry.Timestamps))
			for _, ts := range entry.Timestamps {
				if ts > cutoff {
					valid = append(valid, ts)
				}
			}
			entry.Timestamps = valid

			if len(valid) >= max {
				rateLimitMu.Unlock()
				w.Header().Set("Retry-After", "60")
				helper.Error(w, "Too many requests", map[string]string{"rate_limit": "slow_down"}, http.StatusTooManyRequests)
				return
			}

			entry.Timestamps = append(entry.Timestamps, now)
			rateLimitMu.Unlock()

			next.ServeHTTP(w, r)
		})
	}
}

// clientIP returns the network peer address only. The X-Forwarded-For header
// is intentionally ignored because it can be spoofed by any client and would
// allow bypassing the rate limit.
func clientIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

// rateLimitCleanup periodically prunes expired timestamps and removes idle
// entries so the in-memory map stays bounded.
func rateLimitCleanup(globalWindow, authWindow int) {
	window := globalWindow
	if authWindow > window {
		window = authWindow
	}
	if window < 1 {
		window = 1
	}

	for {
		time.Sleep(time.Duration(window) * time.Second)
		now := time.Now().Unix()
		cutoff := now - int64(window)

		rateLimitMu.Lock()
		for key, entry := range rateLimitCache {
			valid := entry.Timestamps[:0]
			for _, ts := range entry.Timestamps {
				if ts > cutoff {
					valid = append(valid, ts)
				}
			}
			if len(valid) == 0 {
				delete(rateLimitCache, key)
			} else {
				entry.Timestamps = valid
			}
		}
		rateLimitMu.Unlock()
	}
}
