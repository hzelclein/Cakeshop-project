package handler

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/url"
	"strings"
	"time"

	"cake-shop-backend/internal/helper"
	"cake-shop-backend/internal/model"

	"golang.org/x/oauth2"
)

const googleOAuthStateSession = "google_oauth_state"

// googleUserInfo mirrors the payload returned by the Google UserInfo endpoint
// (https://www.googleapis.com/oauth2/v2/userinfo) when requested with the
// userinfo.email and userinfo.profile scopes.
type googleUserInfo struct {
	ID            string `json:"id"`
	Email         string `json:"email"`
	VerifiedEmail bool   `json:"verified_email"`
	Name          string `json:"name"`
	Picture       string `json:"picture"`
}

// oauthState wraps the values we need to remember between the initial
// redirect to Google and the callback so the return target survives the
// round-trip.
type oauthState struct {
	Redirect string `json:"redirect"`
}

// LoginWithGoogle starts the authorization-code flow. The browser is sent to
// Google; after the user consents, Google redirects back to GoogleCallback.
func (h *AuthHandler) LoginWithGoogle(w http.ResponseWriter, r *http.Request) {
	if h.GoogleOAuth == nil || !h.GoogleEnabled {
		helper.Error(w, "Google login is not enabled", nil, http.StatusBadRequest)
		return
	}

	redirect := r.URL.Query().Get("redirect")
	if redirect == "" {
		redirect = "/products"
	}
	// Only allow same-origin-ish relative destinations to avoid open redirects.
	if strings.HasPrefix(redirect, "http://") || strings.HasPrefix(redirect, "https://") || strings.HasPrefix(redirect, "//") {
		redirect = "/products"
	}

	stateVal, err := json.Marshal(oauthState{Redirect: redirect})
	if err != nil {
		helper.Error(w, "Could not start Google login", nil, http.StatusInternalServerError)
		return
	}

	state := base64URLEncode(stateVal)
	http.SetCookie(w, &http.Cookie{
		Name:     googleOAuthStateSession,
		Value:    state,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   600,
	})

	authURL := h.GoogleOAuth.AuthCodeURL(state, oauth2.AccessTypeOnline)
	http.Redirect(w, r, authURL, http.StatusFound)
}

// GoogleCallback exchanges the authorization code for tokens, fetches the
// user's Google profile, finds or creates the matching Bromike account, logs
// them in by setting the same auth_token cookie used by password login, and
// redirects back to the frontend.
func (h *AuthHandler) GoogleCallback(w http.ResponseWriter, r *http.Request) {
	if h.GoogleOAuth == nil || !h.GoogleEnabled {
		helper.Error(w, "Google login is not enabled", nil, http.StatusBadRequest)
		return
	}

	queryErr := r.URL.Query().Get("error")
	if queryErr != "" {
		h.redirectWithError(w, r, queryErr)
		return
	}

	code := r.URL.Query().Get("code")
	if code == "" {
		h.redirectWithError(w, r, "Missing authorization code")
		return
	}

	// Verify CSRF state: compare the value returned by Google with the one we
	// stored in a cookie before the redirect.
	storedState, err := r.Cookie(googleOAuthStateSession)
	if err != nil || storedState.Value == "" {
		h.redirectWithError(w, r, "OAuth session expired, please try again")
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     googleOAuthStateSession,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})

	receivedState := r.URL.Query().Get("state")
	if receivedState == "" || storedState.Value != receivedState {
		h.redirectWithError(w, r, "Invalid OAuth state")
		return
	}

	var st oauthState
	if err := json.Unmarshal(base64URLDecode(receivedState), &st); err != nil {
		h.redirectWithError(w, r, "Invalid OAuth state")
		return
	}
	redirect := st.Redirect
	if redirect == "" {
		redirect = "/products"
	}

	ctx, cancel := context.WithTimeout(r.Context(), 15*time.Second)
	defer cancel()

	token, err := h.GoogleOAuth.Exchange(ctx, code)
	if err != nil {
		h.redirectWithError(w, r, "Failed to exchange Google code")
		return
	}

	info, err := h.fetchGoogleUser(ctx, token.AccessToken)
	if err != nil || info.ID == "" || info.Email == "" {
		h.redirectWithError(w, r, "Could not retrieve Google profile")
		return
	}

	user, err := h.upsertGoogleUser(info)
	if err != nil {
		h.redirectWithError(w, r, "Could not finalize Google sign-in")
		return
	}

	if err := h.issueAuthCookie(w, user.ID); err != nil {
		h.redirectWithError(w, r, "Could not create session")
		return
	}

	fullRedirect := h.frontendURL(redirect)
	http.Redirect(w, r, fullRedirect+"?oauth=success", http.StatusFound)
}

// fetchGoogleUser calls Google's UserInfo endpoint with the given access
// token and decodes the profile.
func (h *AuthHandler) fetchGoogleUser(ctx context.Context, accessToken string) (*googleUserInfo, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, "https://www.googleapis.com/oauth2/v2/userinfo", nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, &oauthUserinfoError{status: resp.StatusCode}
	}

	var info googleUserInfo
	if err := json.NewDecoder(resp.Body).Decode(&info); err != nil {
		return nil, err
	}
	return &info, nil
}

type oauthUserinfoError struct {
	status int
}

func (e *oauthUserinfoError) Error() string {
	return "google userinfo returned status " + http.StatusText(e.status)
}

// upsertGoogleUser finds an existing user by Google ID, else by email, or
// creates a brand new one. It also links the Google ID to an existing
// password-based account with the same email so future sign-ins match.
func (h *AuthHandler) upsertGoogleUser(info *googleUserInfo) (*model.User, error) {
	if u, err := model.FindUserByGoogleID(h.DB, info.ID); err == nil {
		return u, nil
	}

	if u, err := model.FindUserByEmail(h.DB, info.Email); err == nil {
		if u.Provider == "password" && u.GoogleID == "" {
			if err := model.LinkGoogleToExistingUser(h.DB, u.ID, info.ID); err != nil {
				return nil, err
			}
			u.GoogleID = info.ID
			u.Provider = "google"
		}
		return u, nil
	}

	name := strings.TrimSpace(info.Name)
	if name == "" {
		name = info.Email
	}
	id, err := model.CreateGoogleUser(h.DB, name, info.Email, info.ID)
	if err != nil {
		return nil, err
	}
	return model.FindUserByID(h.DB, id)
}

// issueAuthCookie creates a new auth token for the user and writes the same
// httpOnly cookie used by password login.
func (h *AuthHandler) issueAuthCookie(w http.ResponseWriter, userID int64) error {
	token := generateToken()
	_, expiresAt, err := model.CreateAuthToken(h.DB, userID, token)
	if err != nil {
		return err
	}
	model.PurgeExpiredTokens(h.DB)

	http.SetCookie(w, &http.Cookie{
		Name:     "auth_token",
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Expires:  expiresAt,
	})
	return nil
}

func (h *AuthHandler) redirectWithError(w http.ResponseWriter, r *http.Request, msg string) {
	http.Redirect(w, r, h.frontendURL("/login")+"?oauth=error&message="+url.QueryEscape(msg), http.StatusFound)
}

func (h *AuthHandler) frontendURL(path string) string {
	base := strings.TrimRight(h.FrontendURL, "/")
	if base == "" {
		base = "/"
	}
	if !strings.HasPrefix(path, "/") {
		path = "/" + path
	}
	return base + path
}

func base64URLEncode(b []byte) string {
	return base64.RawURLEncoding.EncodeToString(b)
}

func base64URLDecode(s string) []byte {
	b, err := base64.RawURLEncoding.DecodeString(s)
	if err != nil {
		return nil
	}
	return b
}
