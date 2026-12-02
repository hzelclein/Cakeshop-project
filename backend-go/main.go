package main

import (
	"fmt"
	"log"
	"net/http"

	"cake-shop-backend/internal/config"
	"cake-shop-backend/internal/database"
	"cake-shop-backend/internal/handler"
	"cake-shop-backend/internal/middleware"
	"cake-shop-backend/internal/sse"

	"golang.org/x/oauth2"
)

func main() {
	cfg := config.Load()

	db, err := database.Connect(cfg.DB.Host, cfg.DB.Port, cfg.DB.Database, cfg.DB.Username, cfg.DB.Password)
	if err != nil {
		log.Fatalf("Database connection failed: %v", err)
	}
	log.Println("Database connected successfully")

	if err := database.Migrate(db); err != nil {
		log.Printf("Schema migration warning: %v", err)
	}

	go sse.DefaultHub.Cleanup()

	corsMiddleware := middleware.CORS(cfg.CORS.AllowedOrigins, cfg.CORS.AllowPrivateLAN)
	securityHeadersMiddleware := middleware.SecurityHeaders()
	csrfMiddleware := middleware.CSRF(cfg.App.Key)
	rateLimitMiddleware := middleware.RateLimit(
		cfg.RateLimit.Global.Max, cfg.RateLimit.Global.Window,
		cfg.RateLimit.Auth.Max, cfg.RateLimit.Auth.Window,
	)

	authMw := middleware.Auth(db)
	adminMw := middleware.Admin

	mux := http.NewServeMux()

	authH := &handler.AuthHandler{DB: db, FrontendURL: cfg.FrontendURL}
	if cfg.Google.Enabled && cfg.Google.ClientID != "" && cfg.Google.ClientSecret != "" {
		authH.GoogleOAuth = &oauth2.Config{
			ClientID:     cfg.Google.ClientID,
			ClientSecret: cfg.Google.ClientSecret,
			RedirectURL:  cfg.Google.RedirectURL,
			Scopes: []string{
				"https://www.googleapis.com/auth/userinfo.email",
				"https://www.googleapis.com/auth/userinfo.profile",
			},
			Endpoint: oauth2.Endpoint{
				AuthURL:  "https://accounts.google.com/o/oauth2/auth",
				TokenURL: "https://oauth2.googleapis.com/token",
			},
		}
		authH.GoogleEnabled = true
	}
	productH := &handler.ProductHandler{DB: db}
	orderH := &handler.OrderHandler{DB: db}
	manualOrderH := &handler.ManualOrderHandler{DB: db}
	paymentH := &handler.PaymentHandler{DB: db}
	dashboardH := &handler.DashboardHandler{DB: db}
	notifH := &handler.NotificationHandler{DB: db}
	storeH := &handler.StoreHandler{DB: db}
	bannerH := &handler.BannerHandler{DB: db}

	// Root
	mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"success":true,"message":"Cake Shop Backend is running","data":{"app_name":"cake-shop-backend","env":"` + cfg.App.Env + `","debug":` + fmt.Sprintf("%v", cfg.App.Debug) + `}}`))
	})

	// CSRF token
	mux.HandleFunc("GET /api/csrf-token", func(w http.ResponseWriter, r *http.Request) {
		http.HandlerFunc(middleware.CSRFToken(cfg.App.Key)).ServeHTTP(w, r)
	})

	// Test
	mux.HandleFunc("GET /api/test", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"success":true,"message":"API Test works","data":{"method":"GET"}}`))
	})

	// Auth
	mux.HandleFunc("POST /api/register", authH.Register)
	mux.HandleFunc("POST /api/login", authH.Login)
	mux.HandleFunc("GET /api/auth/google", authH.LoginWithGoogle)
	mux.HandleFunc("GET /api/auth/google/callback", authH.GoogleCallback)
	handle(mux, "POST /api/logout", authH.Logout, authMw)
	handle(mux, "GET /api/me", authH.Me, authMw)
	handle(mux, "PATCH /api/profile", authH.UpdateProfile, authMw)

	// Products (public)
	mux.HandleFunc("GET /api/products", productH.Index)
	mux.HandleFunc("GET /api/products/{id}", productH.Show)

	// Products (admin)
	handle(mux, "GET /api/admin/products", productH.AdminIndex, authMw, adminMw)
	handle(mux, "POST /api/admin/products", productH.Store, authMw, adminMw)
	handle(mux, "PUT /api/admin/products/{id}", productH.Update, authMw, adminMw)
	handle(mux, "DELETE /api/admin/products/{id}", productH.Destroy, authMw, adminMw)

	// Payment settings (public)
	mux.HandleFunc("GET /api/payment-settings", paymentH.PublicIndex)

	// Store settings (public)
	mux.HandleFunc("GET /api/store-settings", storeH.PublicIndex)

	// Banners (public)
	mux.HandleFunc("GET /api/banners", bannerH.PublicIndex)

	// Banners (admin)
	handle(mux, "GET /api/admin/banners", bannerH.AdminIndex, authMw, adminMw)
	handle(mux, "POST /api/admin/banners", bannerH.Store, authMw, adminMw)
	handle(mux, "PUT /api/admin/banners/{id}", bannerH.Update, authMw, adminMw)
	handle(mux, "DELETE /api/admin/banners/{id}", bannerH.Destroy, authMw, adminMw)

	// Payment settings (admin)
	handle(mux, "GET /api/admin/payment-settings", paymentH.AdminIndex, authMw, adminMw)
	handle(mux, "PUT /api/admin/payment-settings/cod", paymentH.UpdateCOD, authMw, adminMw)
	handle(mux, "PUT /api/admin/payment-settings/transfer", paymentH.UpdateTransfer, authMw, adminMw)
	handle(mux, "PUT /api/admin/payment-settings/qris", paymentH.UpdateQRIS, authMw, adminMw)

	// Store settings (admin)
	handle(mux, "GET /api/admin/store-settings", storeH.AdminIndex, authMw, adminMw)
	handle(mux, "PUT /api/admin/store-settings", storeH.Update, authMw, adminMw)

	// Orders (user)
	handle(mux, "POST /api/orders", orderH.Store, authMw)
	handle(mux, "GET /api/orders", orderH.Index, authMw)
	handle(mux, "GET /api/orders/{id}", orderH.Show, authMw)
	handle(mux, "POST /api/orders/{id}/payment-proof", orderH.UploadProof, authMw)
	handle(mux, "POST /api/orders/{id}/submit", orderH.Submit, authMw)

	// Dashboard (admin)
	handle(mux, "GET /api/admin/dashboard", dashboardH.Index, authMw, adminMw)

	// Orders (admin)
	handle(mux, "GET /api/admin/orders", orderH.AdminIndex, authMw, adminMw)
	handle(mux, "GET /api/admin/orders/{id}", orderH.AdminShow, authMw, adminMw)
	handle(mux, "PATCH /api/admin/orders/{id}/status", orderH.UpdateStatus, authMw, adminMw)

	// Manual orders (admin)
	handle(mux, "GET /api/admin/customers", manualOrderH.Customers, authMw, adminMw)
	handle(mux, "POST /api/admin/orders", manualOrderH.Store, authMw, adminMw)
	handle(mux, "PUT /api/admin/orders/{id}", manualOrderH.Update, authMw, adminMw)
	handle(mux, "DELETE /api/admin/orders/{id}", manualOrderH.Destroy, authMw, adminMw)

	// Payment proofs (admin)
	handle(mux, "GET /api/admin/payment-proofs", paymentH.AdminIndexProofs, authMw, adminMw)
	handle(mux, "POST /api/admin/payment-proofs/{id}/approve", paymentH.ApproveProof, authMw, adminMw)
	handle(mux, "POST /api/admin/payment-proofs/{id}/reject", paymentH.RejectProof, authMw, adminMw)

	// Notifications
	handle(mux, "GET /api/notifications/stream", notifH.Stream, authMw)
	handle(mux, "GET /api/notifications", notifH.Index, authMw)
	handle(mux, "GET /api/notifications/unread-count", notifH.UnreadCount, authMw)
	handle(mux, "PATCH /api/notifications/{id}/read", notifH.MarkRead, authMw)
	handle(mux, "PATCH /api/notifications/read-all", notifH.MarkAllRead, authMw)

	// Apply global middleware
	handler := http.Handler(mux)
	if cfg.RateLimit.Enabled {
		handler = rateLimitMiddleware(handler)
	}
	handler = csrfMiddleware(handler)
	handler = corsMiddleware(handler)
	// Outermost so the security headers land on every response, including CORS
	// preflight OPTIONS and error/4xx responses.
	handler = securityHeadersMiddleware(handler)

	addr := ":" + cfg.Port
	log.Printf("Server starting on %s", addr)
	if err := http.ListenAndServe(addr, handler); err != nil {
		log.Fatalf("Server failed: %v", err)
	}
}

// handle wraps a handler function with middleware chain and registers it
func handle(mux *http.ServeMux, pattern string, fn http.HandlerFunc, middlewares ...func(http.Handler) http.Handler) {
	var h http.Handler = fn
	for i := len(middlewares) - 1; i >= 0; i-- {
		h = middlewares[i](h)
	}
	mux.Handle(pattern, h)
}
