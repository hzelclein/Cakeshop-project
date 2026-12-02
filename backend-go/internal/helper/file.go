package helper

import (
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"path/filepath"
	"strings"
)

var allowedMIME = map[string]bool{
	"image/jpeg": true,
	"image/png":  true,
	"image/webp": true,
	"image/gif":  true,
}

const (
	MaxProductSize = 5 << 20 // 5MB
	MaxQRIS        = 5 << 20 // 5MB
)

// UploadImage uploads a product image to Cloudinary and returns the public URL.
func UploadImage(file multipart.File, header *multipart.FileHeader, folder string) (string, error) {
	defer file.Close()

	if header.Size > MaxProductSize {
		return "", fmt.Errorf("file too large (max 5MB)")
	}

	buf := make([]byte, 512)
	file.Read(buf)
	file.Seek(0, 0)

	if !allowedMIME[http.DetectContentType(buf)] {
		return "", fmt.Errorf("invalid file type (allowed: JPEG, PNG, WebP, GIF)")
	}

	filename := "image" + strings.ToLower(filepath.Ext(header.Filename))
	if filename == "image" {
		filename = "image.jpg"
	}

	url, _, err := UploadToCloudinary(file, filename, folder)
	if err != nil {
		return "", err
	}

	return url, nil
}

// UploadFile uploads a file (payment proof / QRIS) to Cloudinary and returns the public URL.
func UploadFile(file multipart.File, header *multipart.FileHeader, folder string, maxSize int64) (string, error) {
	defer file.Close()

	if header.Size > maxSize {
		return "", fmt.Errorf("file too large (max %dMB)", maxSize/(1<<20))
	}

	filename := "image" + strings.ToLower(filepath.Ext(header.Filename))
	if filename == "image" {
		filename = "image.jpg"
	}

	url, _, err := UploadToCloudinary(file, filename, folder)
	if err != nil {
		return "", err
	}

	return url, nil
}

// DeleteFile deletes an image from Cloudinary by URL or public_id.
func DeleteFile(value string) {
	if value == "" {
		return
	}
	DeleteFromCloudinary(value)
}

// GetReader returns an io.Reader-friendly accessor (kept for compatibility).
func GetReader(r io.Reader) io.Reader { return r }
