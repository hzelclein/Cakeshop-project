package model

import (
	"crypto/sha256"
	"database/sql"
	"fmt"
	"time"
)

type AuthToken struct {
	ID        int64     `json:"id"`
	UserID    int64     `json:"user_id"`
	TokenHash string    `json:"-"`
	ExpiresAt time.Time `json:"expires_at"`
}

func CreateAuthToken(db *sql.DB, userID int64, token string) (string, time.Time, error) {
	hash := sha256.Sum256([]byte(token))
	hashHex := fmt.Sprintf("%x", hash)
	expiresAt := time.Now().Add(7 * 24 * time.Hour)

	_, err := db.Exec(
		"INSERT INTO auth_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
		userID, hashHex, expiresAt,
	)
	return hashHex, expiresAt, err
}

func PurgeExpiredTokens(db *sql.DB) {
	db.Exec("DELETE FROM auth_tokens WHERE expires_at < NOW()")
}

func DeleteToken(db *sql.DB, tokenHash string) {
	db.Exec("DELETE FROM auth_tokens WHERE token_hash = ?", tokenHash)
}
