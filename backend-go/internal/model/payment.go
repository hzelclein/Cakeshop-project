package model

import (
	"database/sql"
	"strings"
	"time"
)

type PaymentSetting struct {
	ID            int64     `json:"id"`
	Type          string    `json:"type"`
	BankName      *string   `json:"bank_name"`
	AccountName   *string   `json:"account_name"`
	AccountNumber *string   `json:"account_number"`
	QRISImage     *string   `json:"qris_image"`
	IsActive      bool      `json:"is_active"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type PaymentProof struct {
	ID              int64      `json:"id"`
	OrderID         int64      `json:"order_id"`
	FilePath        string     `json:"file_path"`
	Status          string     `json:"status"`
	RejectionReason *string    `json:"rejection_reason"`
	VerifiedBy      *int64     `json:"verified_by"`
	VerifiedAt      *time.Time `json:"verified_at"`
	CreatedAt       time.Time  `json:"created_at"`

	OrderNumber  *string `json:"order_number,omitempty"`
	OrderStatus  *string `json:"order_status,omitempty"`
	UserName     *string `json:"user_name,omitempty"`
	UserEmail    *string `json:"user_email,omitempty"`
}

func FindPaymentSettingByType(db *sql.DB, pType string) (*PaymentSetting, error) {
	s := &PaymentSetting{}
	var isActive int
	err := db.QueryRow(
		"SELECT id, type, bank_name, account_name, account_number, qris_image, is_active, created_at, updated_at FROM payment_settings WHERE type = ? LIMIT 1",
		pType,
	).Scan(&s.ID, &s.Type, &s.BankName, &s.AccountName, &s.AccountNumber, &s.QRISImage, &isActive, &s.CreatedAt, &s.UpdatedAt)
	if err != nil {
		return nil, err
	}
	s.IsActive = isActive == 1
	return s, nil
}

func AllPaymentSettings(db *sql.DB) ([]PaymentSetting, error) {
	rows, err := db.Query(
		`SELECT id, type, bank_name, account_name, account_number, qris_image, is_active, created_at, updated_at
		 FROM payment_settings ORDER BY FIELD(type, 'cod', 'transfer', 'qris'), id`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var settings []PaymentSetting
	for rows.Next() {
		var s PaymentSetting
		var isActive int
		rows.Scan(&s.ID, &s.Type, &s.BankName, &s.AccountName, &s.AccountNumber, &s.QRISImage, &isActive, &s.CreatedAt, &s.UpdatedAt)
		s.IsActive = isActive == 1
		settings = append(settings, s)
	}
	return settings, nil
}

func UpsertPaymentSetting(db *sql.DB, pType string, bankName, accountName, accountNumber, qrisImage *string, isActive bool) error {
	var activeInt int
	if isActive {
		activeInt = 1
	}
	_, err := db.Exec(
		`INSERT INTO payment_settings (type, bank_name, account_name, account_number, qris_image, is_active)
		 VALUES (?, ?, ?, ?, ?, ?)
		 ON DUPLICATE KEY UPDATE bank_name=VALUES(bank_name), account_name=VALUES(account_name),
			account_number=VALUES(account_number), qris_image=VALUES(qris_image), is_active=VALUES(is_active)`,
		pType, bankName, accountName, accountNumber, qrisImage, activeInt,
	)
	return err
}

func CreatePaymentProof(db *sql.DB, orderID int64, filePath string) (int64, error) {
	res, err := db.Exec(
		"INSERT INTO payment_proofs (order_id, file_path, status) VALUES (?, ?, 'pending')",
		orderID, filePath,
	)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func FindPaymentProofByID(db *sql.DB, id int64) (*PaymentProof, error) {
	p := &PaymentProof{}
	err := db.QueryRow(
		`SELECT pp.id, pp.order_id, pp.file_path, pp.status, pp.rejection_reason, pp.verified_by, pp.verified_at, pp.created_at,
			o.order_number, o.status, u.name, u.email
		 FROM payment_proofs pp
		 JOIN orders o ON o.id = pp.order_id
		 JOIN users u ON u.id = o.user_id
		 WHERE pp.id = ? LIMIT 1`, id,
	).Scan(&p.ID, &p.OrderID, &p.FilePath, &p.Status, &p.RejectionReason, &p.VerifiedBy, &p.VerifiedAt, &p.CreatedAt,
		&p.OrderNumber, &p.OrderStatus, &p.UserName, &p.UserEmail)
	if err != nil {
		return nil, err
	}
	return p, nil
}

func PaymentProofsForOrder(db *sql.DB, orderID int64) ([]PaymentProof, error) {
	rows, err := db.Query(
		`SELECT id, order_id, file_path, status, rejection_reason, verified_by, verified_at, created_at
		 FROM payment_proofs WHERE order_id = ? ORDER BY id DESC`, orderID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanPaymentProofs(rows)
}

func PaymentProofsForOrders(db *sql.DB, orderIDs []int64) ([]PaymentProof, error) {
	if len(orderIDs) == 0 {
		return []PaymentProof{}, nil
	}
	placeholders := make([]string, len(orderIDs))
	args := make([]interface{}, len(orderIDs))
	for i, id := range orderIDs {
		placeholders[i] = "?"
		args[i] = id
	}
	rows, err := db.Query(
		`SELECT id, order_id, file_path, status, rejection_reason, verified_by, verified_at, created_at
		 FROM payment_proofs WHERE order_id IN (`+placeholdersStr(placeholders)+`) ORDER BY order_id ASC, id DESC`, args...,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanPaymentProofs(rows)
}

func SetPaymentProofStatus(db Executer, id int64, status string, verifiedBy int64, reason *string) error {
	_, err := db.Exec(
		`UPDATE payment_proofs SET status=?, rejection_reason=?, verified_by=?, verified_at=NOW() WHERE id=?`,
		status, reason, verifiedBy, id,
	)
	return err
}

func HasApprovedProof(db *sql.DB, orderID int64) (bool, error) {
	var count int
	err := db.QueryRow(
		"SELECT COUNT(*) FROM payment_proofs WHERE order_id = ? AND status = 'approved'", orderID,
	).Scan(&count)
	return count > 0, err
}

func SearchPaymentProofs(db *sql.DB, search string, searchID *int64, status string) ([]PaymentProof, error) {
	where := ""
	var args []interface{}

	var conditions []string
	if search != "" {
		cond := "o.order_number LIKE ?"
		args = append(args, "%"+search+"%")
		if searchID != nil {
			cond += " OR pp.id = ? OR pp.order_id = ?"
			args = append(args, *searchID, *searchID)
		}
		conditions = append(conditions, "("+cond+")")
	}
	if status != "" {
		conditions = append(conditions, "pp.status = ?")
		args = append(args, status)
	}
	if len(conditions) > 0 {
		where = " WHERE " + strings.Join(conditions, " AND ")
	}

	rows, err := db.Query(
		`SELECT pp.id, pp.order_id, pp.file_path, pp.status, pp.rejection_reason, pp.verified_by, pp.verified_at, pp.created_at,
			o.order_number, o.status, u.name, u.email
		 FROM payment_proofs pp
		 JOIN orders o ON o.id = pp.order_id
		 JOIN users u ON u.id = o.user_id`+where+` ORDER BY pp.id DESC`, args...,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var proofs []PaymentProof
	for rows.Next() {
		var p PaymentProof
		rows.Scan(&p.ID, &p.OrderID, &p.FilePath, &p.Status, &p.RejectionReason, &p.VerifiedBy, &p.VerifiedAt, &p.CreatedAt,
			&p.OrderNumber, &p.OrderStatus, &p.UserName, &p.UserEmail)
		proofs = append(proofs, p)
	}
	return proofs, nil
}

func scanPaymentProofs(rows *sql.Rows) ([]PaymentProof, error) {
	var proofs []PaymentProof
	for rows.Next() {
		var p PaymentProof
		rows.Scan(&p.ID, &p.OrderID, &p.FilePath, &p.Status, &p.RejectionReason, &p.VerifiedBy, &p.VerifiedAt, &p.CreatedAt)
		proofs = append(proofs, p)
	}
	return proofs, nil
}

func placeholdersStr(placeholders []string) string {
	result := ""
	for i, p := range placeholders {
		if i > 0 {
			result += ","
		}
		result += p
	}
	return result
}
