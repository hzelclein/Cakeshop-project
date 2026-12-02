package helper

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"fmt"
	"strconv"
	"strings"
	"time"
)

const (
	CSRFTokenLifetime = 7200
)

func GenerateCSRF(secret string) string {
	return GenerateCSRFWithUser("0", secret)
}

func GenerateCSRFWithUser(userID string, secret string) string {
	nonce := make([]byte, 32)
	rand.Read(nonce)

	expiry := time.Now().Unix() + CSRFTokenLifetime
	payload := fmt.Sprintf("%s:%s:%d", userID, hexEncode(nonce), expiry)

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(payload))
	signature := hexEncode(mac.Sum(nil))

	return base64.RawURLEncoding.EncodeToString([]byte(payload + ":" + signature))
}

func ValidateCSRF(token, secret string) bool {
	data, err := base64.RawURLEncoding.DecodeString(token)
	if err != nil {
		return false
	}

	parts := strings.SplitN(string(data), ":", 4)
	if len(parts) != 4 {
		return false
	}

	userID, nonce, expiryStr, signature := parts[0], parts[1], parts[2], parts[3]
	payload := userID + ":" + nonce + ":" + expiryStr

	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(payload))
	expected := hexEncode(mac.Sum(nil))

	if !hmac.Equal([]byte(signature), []byte(expected)) {
		return false
	}

	expiry, err := strconv.ParseInt(expiryStr, 10, 64)
	if err != nil || time.Now().Unix() > expiry {
		return false
	}

	return true
}

func hexEncode(b []byte) string {
	return fmt.Sprintf("%x", b)
}
