package model

import (
	"database/sql"
	"time"
)

type User struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Phone     string    `json:"phone"`
	Address   string    `json:"address"`
	Password  string    `json:"-"`
	Role      string    `json:"role"`
	Provider  string    `json:"provider"`
	GoogleID  string    `json:"-"`
	CreatedAt time.Time `json:"created_at"`
}

func CreateUser(db *sql.DB, name, email, password, role string, phone, address *string) (int64, error) {
	res, err := db.Exec(
		"INSERT INTO users (name, email, phone, address, password, role) VALUES (?, ?, ?, ?, ?, ?)",
		name, email, phone, address, password, role,
	)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func UpdateContact(db *sql.DB, id int64, phone, address string) error {
	_, err := db.Exec("UPDATE users SET phone = ?, address = ? WHERE id = ?", phone, address, id)
	return err
}

func FindUserByEmail(db *sql.DB, email string) (*User, error) {
	u := &User{}
	err := db.QueryRow(
		"SELECT id, name, email, COALESCE(phone,''), COALESCE(address,''), password, role, provider, COALESCE(google_id,''), created_at FROM users WHERE email = ? LIMIT 1",
		email,
	).Scan(&u.ID, &u.Name, &u.Email, &u.Phone, &u.Address, &u.Password, &u.Role, &u.Provider, &u.GoogleID, &u.CreatedAt)
	if err != nil {
		return nil, err
	}
	return u, nil
}

func FindUserByGoogleID(db *sql.DB, googleID string) (*User, error) {
	u := &User{}
	err := db.QueryRow(
		"SELECT id, name, email, COALESCE(phone,''), COALESCE(address,''), password, role, provider, COALESCE(google_id,''), created_at FROM users WHERE google_id = ? LIMIT 1",
		googleID,
	).Scan(&u.ID, &u.Name, &u.Email, &u.Phone, &u.Address, &u.Password, &u.Role, &u.Provider, &u.GoogleID, &u.CreatedAt)
	if err != nil {
		return nil, err
	}
	return u, nil
}

func CreateGoogleUser(db *sql.DB, name, email, googleID string) (int64, error) {
	res, err := db.Exec(
		"INSERT INTO users (name, email, password, role, provider, google_id) VALUES (?, ?, '', 'user', 'google', ?)",
		name, email, googleID,
	)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func LinkGoogleToExistingUser(db *sql.DB, id int64, googleID string) error {
	_, err := db.Exec(
		"UPDATE users SET provider = 'google', google_id = ? WHERE id = ?",
		googleID, id,
	)
	return err
}

func FindUserByID(db *sql.DB, id int64) (*User, error) {
	u := &User{}
	err := db.QueryRow(
		"SELECT id, name, email, COALESCE(phone,''), COALESCE(address,''), password, role, provider, COALESCE(google_id,''), created_at FROM users WHERE id = ? LIMIT 1",
		id,
	).Scan(&u.ID, &u.Name, &u.Email, &u.Phone, &u.Address, &u.Password, &u.Role, &u.Provider, &u.GoogleID, &u.CreatedAt)
	if err != nil {
		return nil, err
	}
	return u, nil
}

func AllCustomers(db *sql.DB) ([]User, error) {
	rows, err := db.Query("SELECT id, name, email, COALESCE(phone,''), COALESCE(address,'') FROM users WHERE role = 'user' ORDER BY name ASC, id ASC")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var users []User
	for rows.Next() {
		var u User
		rows.Scan(&u.ID, &u.Name, &u.Email, &u.Phone, &u.Address)
		users = append(users, u)
	}
	return users, nil
}
