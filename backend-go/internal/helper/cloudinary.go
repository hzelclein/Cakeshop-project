package helper

import (
	"bytes"
	"crypto/sha1"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"cake-shop-backend/internal/config"
)

type cloudinaryResult struct {
	PublicID  string `json:"public_id"`
	SecureURL string `json:"secure_url"`
	URL       string `json:"url"`
}

// UploadToCloudinary uploads an image to Cloudinary using the unsigned upload
// preset and returns the secure URL and public_id.
func UploadToCloudinary(file io.Reader, filename, folder string) (string, string, error) {
	cfg := config.Load()
	cloudName := cfg.Cloudinary.CloudName
	uploadPreset := cfg.Cloudinary.UploadPreset

	if cloudName == "" || uploadPreset == "" {
		return "", "", fmt.Errorf("cloudinary is not configured")
	}

	endpoint := "https://api.cloudinary.com/v1_1/" + cloudName + "/image/upload"

	var buf bytes.Buffer
	writer := multipart.NewWriter(&buf)

	part, err := writer.CreateFormFile("file", filename)
	if err != nil {
		return "", "", err
	}
	if _, err := io.Copy(part, file); err != nil {
		return "", "", err
	}

	writer.WriteField("upload_preset", uploadPreset)

	if folder != "" {
		writer.WriteField("folder", folder)
	}

	if err := writer.Close(); err != nil {
		return "", "", err
	}

	req, err := http.NewRequest("POST", endpoint, &buf)
	if err != nil {
		return "", "", err
	}
	req.Header.Set("Content-Type", writer.FormDataContentType())

	client := &http.Client{Timeout: 60 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", "", fmt.Errorf("cloudinary upload failed: %w", err)
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != http.StatusOK {
		return "", "", fmt.Errorf("cloudinary upload failed with status %d: %s", resp.StatusCode, string(body))
	}

	var result cloudinaryResult
	if err := json.Unmarshal(body, &result); err != nil {
		return "", "", err
	}

	imageURL := result.SecureURL
	if imageURL == "" {
		imageURL = result.URL
	}

	return imageURL, result.PublicID, nil
}

// DeleteFromCloudinary deletes an image from Cloudinary using signed API call.
// It accepts either a full URL or a public_id.
func DeleteFromCloudinary(value string) error {
	if value == "" {
		return nil
	}

	publicID := extractPublicID(value)
	if publicID == "" {
		return nil
	}

	cfg := config.Load()
	cloudName := cfg.Cloudinary.CloudName
	apiKey := cfg.Cloudinary.APIKey
	apiSecret := cfg.Cloudinary.APISecret

	if cloudName == "" || apiKey == "" || apiSecret == "" {
		return fmt.Errorf("cloudinary delete is not configured")
	}

	timestamp := strconv.FormatInt(time.Now().Unix(), 10)

	h := sha1.New()
	h.Write([]byte("public_id=" + publicID + "&timestamp=" + timestamp + apiSecret))
	signature := hex.EncodeToString(h.Sum(nil))

	endpoint := "https://api.cloudinary.com/v1_1/" + cloudName + "/image/destroy"

	form := url.Values{}
	form.Set("public_id", publicID)
	form.Set("timestamp", timestamp)
	form.Set("api_key", apiKey)
	form.Set("signature", signature)

	req, err := http.NewRequest("POST", endpoint, bytes.NewBufferString(form.Encode()))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	client := &http.Client{Timeout: 30 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("cloudinary delete failed: %w", err)
	}
	defer resp.Body.Close()

	return nil
}

// extractPublicID extracts the public_id from a Cloudinary URL.
func extractPublicID(value string) string {
	// If value is already a public_id (no URL, no slash), return as-is
	if !strings.Contains(value, "://") && !strings.Contains(value, "/") {
		return value
	}

	idx := strings.Index(value, "/upload/")
	if idx < 0 {
		return ""
	}

	rest := value[idx+len("/upload/"):]

	// Remove version segment like "v1234567890/"
	if len(rest) > 0 && rest[0] == 'v' {
		if slash := strings.Index(rest, "/"); slash > 0 && slash < len(rest) {
			if _, err := strconv.Atoi(rest[1:slash]); err == nil {
				rest = rest[slash+1:]
			}
		}
	}

	// Strip file extension (only if extension comes after last folder slash)
	if dot := strings.LastIndex(rest, "."); dot > strings.LastIndex(rest, "/") {
		rest = rest[:dot]
	}

	return rest
}
