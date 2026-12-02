package database

import (
	"database/sql"
	"fmt"
	"sync"

	_ "github.com/go-sql-driver/mysql"
)

// Migrate ensures the schema is up to date for features added after the
// original tables were created. It is idempotent and safe to call on every
// startup. Columns are added only when missing.
func Migrate(db *sql.DB) error {
	if err := ensureColumn(db, "users", "provider", "VARCHAR(20) NOT NULL DEFAULT 'password'"); err != nil {
		return err
	}
	if err := ensureColumn(db, "users", "google_id", "VARCHAR(255) NULL DEFAULT NULL"); err != nil {
		return err
	}
	if err := ensureUniqueIndex(db, "users", "uq_users_google_id", "google_id"); err != nil {
		return err
	}
	return nil
}

// ensureColumn adds a column to the given table only if it does not exist yet.
func ensureColumn(db *sql.DB, table, column, definition string) error {
	var count int
	err := db.QueryRow(
		"SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
		table, column,
	).Scan(&count)
	if err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	_, err = db.Exec("ALTER TABLE " + table + " ADD COLUMN " + column + " " + definition)
	return err
}

// ensureUniqueIndex adds a unique index on the given column(s) unless it
// already exists.
func ensureUniqueIndex(db *sql.DB, table, indexName, columns string) error {
	var count int
	err := db.QueryRow(
		"SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?",
		table, indexName,
	).Scan(&count)
	if err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	_, err = db.Exec("ALTER TABLE " + table + " ADD UNIQUE INDEX " + indexName + " (" + columns + ")")
	return err
}

var (
	db   *sql.DB
	once sync.Once
)

func Connect(host, port, name, user, pass string) (*sql.DB, error) {
	var err error
	once.Do(func() {
		dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&collation=utf8mb4_unicode_ci&parseTime=true&loc=Local",
			user, pass, host, port, name)
		db, err = sql.Open("mysql", dsn)
		if err != nil {
			return
		}
		db.SetMaxOpenConns(25)
		db.SetMaxIdleConns(5)
		err = db.Ping()
	})
	if err != nil {
		return nil, fmt.Errorf("database connection failed: %w", err)
	}
	return db, nil
}

func DB() *sql.DB {
	return db
}
