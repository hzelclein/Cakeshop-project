package handler

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"

	"cake-shop-backend/internal/helper"
	"cake-shop-backend/internal/middleware"
	"cake-shop-backend/internal/model"

	"golang.org/x/crypto/bcrypt"
	"golang.org/x/oauth2"
)

type AuthHandler struct {
	DB *sql.DB

	// GoogleOAuth is nil when Google login is disabled (GOOGLE_OAUTH_ENABLED=false).
	GoogleOAuth *oauth2.Config
	// GoogleEnabled reports whether Google login is configured and active.
	GoogleEnabled bool
	// FrontendURL is the base URL users are redirected back to after OAuth.
	FrontendURL string
}

type loginResponse struct {
	Token     string      `json:"token"`
	ExpiresAt string      `json:"expires_at"`
	User      interface{} `json:"user"`
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
		Phone    string `json:"phone"`
		Address  string `json:"address"`
		Role     string `json:"role"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}

	input.Name = strings.TrimSpace(input.Name)
	input.Email = strings.TrimSpace(input.Email)
	input.Phone = strings.TrimSpace(input.Phone)
	input.Address = strings.TrimSpace(input.Address)

	errors := map[string]string{}

	if input.Name == "" {
		errors["name"] = "Name is required"
	}
	if input.Email == "" || !strings.Contains(input.Email, "@") {
		errors["email"] = "A valid email is required"
	}
	if len(input.Password) < 6 {
		errors["password"] = "Password must be at least 6 characters"
	}
	if input.Phone != "" && !isValidPhone(input.Phone) {
		errors["phone"] = "Phone must be a valid phone number"
	}
	if input.Role != "" && input.Role != "user" {
		errors["role"] = "Role must be user"
	}

	if len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	existing, _ := model.FindUserByEmail(h.DB, input.Email)
	if existing != nil {
		helper.Error(w, "Email already registered", map[string]string{"email": "Email already registered"}, http.StatusUnprocessableEntity)
		return
	}

	hash, _ := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)

	var phonePtr, addressPtr *string
	if input.Phone != "" {
		phonePtr = &input.Phone
	}
	if input.Address != "" {
		addressPtr = &input.Address
	}

	id, err := model.CreateUser(h.DB, input.Name, input.Email, string(hash), "user", phonePtr, addressPtr)
	if err != nil {
		helper.Error(w, "Failed to create user", nil, http.StatusInternalServerError)
		return
	}

	helper.Created(w, "User registered successfully", map[string]interface{}{
		"id":      id,
		"name":    input.Name,
		"email":   input.Email,
		"phone":   phonePtr,
		"address": addressPtr,
		"role":    "user",
	})
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}

	input.Email = strings.TrimSpace(input.Email)

	if input.Email == "" || input.Password == "" {
		helper.Error(w, "Email and password are required", nil, http.StatusUnprocessableEntity)
		return
	}

	user, err := model.FindUserByEmail(h.DB, input.Email)
	if err != nil {
		helper.Error(w, "Invalid credentials", nil, http.StatusUnauthorized)
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(input.Password)); err != nil {
		helper.Error(w, "Invalid credentials", nil, http.StatusUnauthorized)
		return
	}

	token := generateToken()
	_, expiresAt, err := model.CreateAuthToken(h.DB, user.ID, token)
	if err != nil {
		helper.Error(w, "Failed to create token", nil, http.StatusInternalServerError)
		return
	}
	model.PurgeExpiredTokens(h.DB)

	cookie := &http.Cookie{
		Name:     "auth_token",
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Expires:  expiresAt,
	}
	http.SetCookie(w, cookie)

	helper.Success(w, "Login successful", loginResponse{
		Token:     token,
		ExpiresAt: expiresAt.Format("2006-01-02 15:04:05"),
		User:      sanitizeUser(user),
	})
}

func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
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

	if rawToken == "" {
		helper.Error(w, "Unauthenticated", nil, http.StatusUnauthorized)
		return
	}

	hash := sha256Hex(rawToken)
	model.DeleteToken(h.DB, hash)

	cookie := &http.Cookie{
		Name:     "auth_token",
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		MaxAge:   -1,
	}
	http.SetCookie(w, cookie)

	helper.Success(w, "Logged out successfully", nil)
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	if user == nil {
		helper.Error(w, "Unauthenticated", nil, http.StatusUnauthorized)
		return
	}
	helper.Success(w, "Authenticated", map[string]interface{}{
		"id":         user.ID,
		"name":       user.Name,
		"email":      user.Email,
		"phone":      user.Phone,
		"address":    user.Address,
		"role":       user.Role,
		"provider":   user.Provider,
		"created_at": user.CreatedAt,
	})
}

func (h *AuthHandler) UpdateProfile(w http.ResponseWriter, r *http.Request) {
	user := middleware.GetUser(r)
	if user == nil {
		helper.Error(w, "Unauthenticated", nil, http.StatusUnauthorized)
		return
	}

	var input struct {
		Phone   string `json:"phone"`
		Address string `json:"address"`
	}
	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		helper.Error(w, "Invalid request body", nil, http.StatusBadRequest)
		return
	}

	input.Phone = strings.TrimSpace(input.Phone)
	input.Address = strings.TrimSpace(input.Address)

	errors := map[string]string{}
	if input.Phone == "" {
		errors["phone"] = "Phone number is required"
	} else if !isValidPhone(input.Phone) {
		errors["phone"] = "Phone must be a valid phone number (8-20 digits)"
	}
	if input.Address == "" {
		errors["address"] = "Full home address is required"
	} else if len(input.Address) < 10 {
		errors["address"] = "Please enter your complete home address (min 10 characters)"
	}

	if len(errors) > 0 {
		helper.Error(w, "Validation failed", errors, http.StatusUnprocessableEntity)
		return
	}

	model.UpdateContact(h.DB, user.ID, input.Phone, input.Address)

	updated, _ := model.FindUserByID(h.DB, user.ID)
	helper.Success(w, "Profile updated successfully", sanitizeUser(updated))
}

func sanitizeUser(u *model.User) map[string]interface{} {
	return map[string]interface{}{
		"id":         u.ID,
		"name":       u.Name,
		"email":      u.Email,
		"phone":      u.Phone,
		"address":    u.Address,
		"role":       u.Role,
		"provider":   u.Provider,
		"created_at": u.CreatedAt,
	}
}

func generateToken() string {
	b := make([]byte, 32)
	rand.Read(b)
	return fmt.Sprintf("%x", b)
}

func sha256Hex(s string) string {
	h := sha256.Sum256([]byte(s))
	return fmt.Sprintf("%x", h)
}

func isValidPhone(s string) bool {
	if len(s) < 8 || len(s) > 20 {
		return false
	}
	for _, c := range s {
		if !(c >= '0' && c <= '9') && c != '+' && c != '(' && c != ')' && c != '-' && c != ' ' {
			return false
		}
	}
	return true
}
