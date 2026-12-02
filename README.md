# Bromike Kitchen — Cake Shop

Full-stack e-commerce application for a home bakery: product catalog, cart and checkout,
order tracking, payment proof upload/verification, real-time notifications, and a complete
admin panel with sales dashboards.

Built as a **React 19 + Vite** SPA backed by a **Go 1.26 REST API** and **MySQL/MariaDB**.

## Features

- Public storefront: products, categories, search/filter, cart, checkout, order history
- Auth: register/login/logout, httpOnly cookie sessions, password reset-ready flow, Google OAuth (optional)
- Payments: COD / bank transfer / QRIS settings managed from the admin panel
- Payment proof upload with admin approve/reject workflow
- Admin panel: products, banners, orders, manual orders, store & payment settings, users, dashboard
- Dashboard: revenue/order trends, status and payment breakdowns, top products/customers, action queue
- Security: bcrypt password hashing, CSRF double-submit, RBAC (admin/user), rate limiting, security headers
- Real-time notifications via Server-Sent Events (SSE)
- Responsive UI (320–1920px) with Tailwind CSS

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Axios, Tailwind CSS, Vite 8 |
| Backend | Go 1.26, `net/http` ServeMux, `database/sql` |
| Database | MySQL / MariaDB 10.4 (XAMPP) |
| Storage | Cloudinary (product images, QRIS, payment proofs) |
| Auth | Cookie sessions + bcrypt + CSRF + Google OAuth 2.0 |

## Project structure

```
.
├── backend-go/          # Go REST API (:8080)
│   ├── cmd/seed/        # Admin seeder
│   ├── internal/        # config, database, handlers, middleware, helpers, models, SSE
│   ├── .env.example     # Environment template (copy to .env)
│   └── main.go
├── frontend/            # React SPA (:5173)
│   ├── src/
│   │   ├── components/  # Shared components
│   │   ├── contexts/    # Auth, Cart, Store, Notification
│   │   ├── hooks/       # Form, modal, table helpers
│   │   ├── layouts/     # Public & admin layouts
│   │   ├── pages/       # Public pages & admin pages
│   │   ├── services/    # API service layer
│   │   └── ui/          # Reusable UI primitives
│   └── .env.example
└── *.md                 # Product, QA, and security notes
```

## Running locally

### Prerequisites

- Go 1.26+
- Node.js 18+ and npm
- XAMPP (Apache + MySQL/MariaDB) or a standalone MySQL server

### 1. Database

Start MySQL and create the database:

```bash
mysql -u root -e "CREATE DATABASE IF NOT EXISTS cake_shop"
```

The Go API runs idempotent migrations automatically on startup.

### 2. Backend

```bash
cd backend-go
cp .env.example .env      # Windows: copy .env.example .env
# edit .env with your DB and (optionally) Cloudinary / Google OAuth values

go run .
# API: http://localhost:8080
```

Create the first admin account:

```bash
go run ./cmd/seed
```

Credentials come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`.
The real `.env` is intentionally **not** included in this repository.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# App: http://localhost:5173
```

The frontend derives the API origin from the current hostname on port `8080`.
Override it with `VITE_API_URL` in `frontend/.env` if the API runs elsewhere.

## Useful commands

```bash
# Backend
go build ./...            # compile check
go run ./cmd/seed         # seed admin account

# Frontend
npm run dev               # dev server
npm run build             # production build
npm run lint              # oxlint
```

## API overview

Public: `GET /api/products`, `GET /api/payment-settings`, `GET /api/store-settings`,
`GET /api/banners`, `POST /api/register`, `POST /api/login`, `GET /api/csrf-token`.

Authenticated: `GET /api/me`, `PATCH /api/profile`, `POST /api/orders`,
`GET /api/orders`, `POST /api/orders/{id}/payment-proof`, notifications & SSE stream.

Admin: `GET /api/admin/dashboard`, product/banner CRUD, order management,
manual orders, payment proof verification, store & payment settings.

## Notes

Detailed QA, security, and feature notes are kept in the accompanying `.md` files.
Some of them describe earlier PHP-era setup instructions; the current implementation is the
Go backend in `backend-go/`.
