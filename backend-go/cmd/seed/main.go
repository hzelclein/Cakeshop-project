package main

import (
	"fmt"
	"log"
	"os"

	"cake-shop-backend/internal/config"
	"cake-shop-backend/internal/database"
	"cake-shop-backend/internal/model"

	"golang.org/x/crypto/bcrypt"
)

func main() {
	cfg := config.Load()
	db, err := database.Connect(cfg.DB.Host, cfg.DB.Port, cfg.DB.Database, cfg.DB.Username, cfg.DB.Password)
	if err != nil {
		log.Fatalf("Database connection failed: %v", err)
	}

	email := cfg.AdminEmail
	if email == "" {
		email = "admin@example.com"
	}
	password := cfg.AdminPass
	if password == "" {
		password = "admin12345"
	}
	name := cfg.AdminName
	if name == "" {
		name = "Admin"
	}

	existing, _ := model.FindUserByEmail(db, email)
	if existing != nil {
		fmt.Printf("Admin user already exists: %s (ID: %d)\n", email, existing.ID)
		os.Exit(0)
	}

	hash, _ := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	id, err := model.CreateUser(db, name, email, string(hash), "admin", nil, nil)
	if err != nil {
		log.Fatalf("Failed to create admin user: %v", err)
	}

	fmt.Printf("Admin user created successfully!\n")
	fmt.Printf("  Email:    %s\n", email)
	fmt.Printf("  Password: %s\n", password)
	fmt.Printf("  ID:       %d\n", id)
}
