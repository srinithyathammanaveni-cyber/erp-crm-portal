# Mini ERP + CRM Operations Portal

A small ERP/CRM system for a wholesale/distribution company: customers, products, stock, and sales challans, built for internal Sales / Warehouse / Accounts / Admin teams.

## Live Deployment

| Layer    | URL |
|----------|-----|
| Frontend | https://erp-crm-portal-y3o3.vercel.app |
| Backend API | https://erp-crm-portal-p8ab.onrender.com |
| Health check | https://erp-crm-portal-p8ab.onrender.com/health |

> Note: the backend is on Render's free tier, so it spins down when idle. The first request after a period of inactivity can take 30–60 seconds to wake up — please be patient on first load.

### Test login credentials (seeded)

| Role      | Email                 | Password        |
|-----------|------------------------|------------------|
| Admin     | admin@erp.test          | Password@123     |
| Sales     | sales@erp.test          | Password@123     |
| Warehouse | warehouse@erp.test      | Password@123     |
| Accounts  | accounts@erp.test       | Password@123     |

## Tech Stack

- **Backend**: Node.js, TypeScript, Express.js, PostgreSQL (`pg`, raw SQL — no ORM), JWT auth, Zod validation
- **Frontend**: React, TypeScript, Vite, React Router, Axios
- **Deployment**: Vercel (frontend) + Render (backend) + Render/Neon/Supabase Postgres

## Project Structure

```
mini-erp-crm/
├── backend/
│   ├── sql/schema.sql        # full DB schema (users, customers, products, stock, challans)
│   ├── src/
│   │   ├── config/           # pg Pool setup
│   │   ├── controllers/      # route handlers / business logic
│   │   ├── middleware/       # auth (JWT), error handler
│   │   ├── routes/           # Express routers
│   │   ├── db/                # migrate.ts + seed.ts scripts
│   │   ├── utils/             # AppError, asyncHandler, pagination
│   │   ├── app.ts / index.ts
│   └── Dockerfile
├── frontend/
│   └── src/
│       ├── api/               # axios client
│       ├── context/           # AuthContext
│       ├── components/        # Layout, ProtectedRoute, StatusBadge, PaginationBar
│       ├── pages/              # login / dashboard / customers / products / challans
│   └── Dockerfile / nginx.conf
├── postman/Mini_ERP_CRM.postman_collection.json
├── docker-compose.yml          # one-command local stack: postgres + backend + frontend
└── README.md
```

## 1. Local Setup

### Prerequisites
- Node.js 18+
- A PostgreSQL database (local install, Docker, or a free cloud instance)

### Option A — Docker Compose (fastest)

```bash
docker compose up --build
```

This starts Postgres, runs migrations + seed, starts the API on `:4000`, and serves the frontend on `:5173`.

### Option B — Manual

**Backend**
```bash
cd backend
cp .env.example .env
# edit .env: set DATABASE_URL to your Postgres connection string, and a JWT_SECRET

npm install
npm run migrate     # applies sql/schema.sql
npm run seed         # creates one login per role + sample data
npm run dev          # starts API on http://localhost:4000
```

Health check: `GET http://localhost:4000/health`

**Frontend**
```bash
cd frontend
cp .env.example .env
# VITE_API_BASE_URL defaults to http://localhost:4000

npm install
npm run dev     # starts UI on http://localhost:5173
```

## 2. Environment Variables

**Backend** (`backend/.env`):

| Variable         | Description                                      |
|------------------|---------------------------------------------------|
| `PORT`           | API port (default 4000)                          |
| `NODE_ENV`       | `development` / `production`                      |
| `DATABASE_URL`   | PostgreSQL connection string                       |
| `JWT_SECRET`     | Long random string used to sign JWTs               |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `8h`)                         |
| `CORS_ORIGIN`    | Comma-separated list of allowed frontend origins   |

**Frontend** (`frontend/.env`):

| Variable              | Description                  |
|-----------------------|-------------------------------|
| `VITE_API_BASE_URL`   | Base URL of the backend API, e.g. `http://localhost:4000` |

Secrets are never committed — both `.env` files are git-ignored; only `.env.example` is checked in.

## 3. API Overview

All endpoints (except `/auth/login`) require `Authorization: Bearer <token>`.

| Module    | Endpoints |
|-----------|-----------|
| Auth      | `POST /auth/login`, `GET /auth/me` |
| Customers | `GET /customers`, `POST /customers`, `GET /customers/:id`, `PUT /customers/:id`, `POST /customers/:id/followups` |
| Products  | `GET /products`, `POST /products`, `GET /products/:id`, `PUT /products/:id`, `POST /products/:id/stock-movements`, `GET /products/:id/stock-movements` |
| Challans  | `GET /challans`, `POST /challans`, `GET /challans/:id`, `PUT /challans/:id`, `POST /challans/:id/confirm`, `POST /challans/:id/cancel` |

List endpoints support `page`, `pageSize`, `search`, and relevant filters (`status`, `customer_type`, `lowStock`).

A ready-to-import **Postman collection** is at `postman/Mini_ERP_CRM.postman_collection.json`. It auto-captures the JWT and the created challan ID into collection variables as you run requests top to bottom.

## 4. Architecture & Key Business Logic

- **Auth**: JWT-based; role is embedded in the token payload. `authenticate` middleware verifies the token; `authorize(...roles)` middleware gates specific routes by role (e.g. only Admin/Warehouse can confirm challans and record stock movements; Admin/Sales manage customers and challans).
- **Sales Challan → Stock deduction**: Confirming a challan and deducting stock happen inside a single Postgres transaction with `SELECT ... FOR UPDATE` row locks on every affected product. If any line item would push a product's stock negative, the entire transaction throws and rolls back with a clear "insufficient stock" error listing every shortfall — so a challan is never partially confirmed.
- **Product snapshots**: Each `challan_item` stores its own `product_name_snap`, `product_sku_snap`, and `unit_price_snap` at the moment the challan was created, independent of the live `products` row. This keeps historical challans accurate even if a product is later renamed or repriced.
- **Stock movement log**: Every stock change (manual IN/OUT, or a challan confirm) writes a `stock_movements` row with quantity, type, reason, reference, and who performed it — giving a full audit trail per product.
- **Challan numbers**: auto-generated as `CH-YYYYMMDD-####`, sequential per day.
- **Cancel semantics**: Only `Draft` challans can be cancelled (no stock was ever touched at that point). A `Confirmed` challan cannot be cancelled directly, since stock has already left; a manual stock-IN adjustment is used for returns instead.

## 5. Deployment

This project is deployed on free-tier hosting:

| Layer     | Provider used |
|-----------|---------------------|
| Database  | Render PostgreSQL (free tier) |
| Backend   | Render (Web Service, Node) |
| Frontend  | Vercel |

### Backend (Render)
1. Push this repo to GitHub.
2. Render → New → Web Service → point at the `backend/` directory.
3. Build command: `npm install && npm run build`
4. Start command: `npm run migrate && npm run seed && npm start`
5. Environment variables: `DATABASE_URL` (from the Render Postgres instance), a strong `JWT_SECRET`, `JWT_EXPIRES_IN=8h`, `CORS_ORIGIN` set to the deployed frontend URL (`https://erp-crm-portal-y3o3.vercel.app`).

### Frontend (Vercel)
1. Import the repo, set root directory to `frontend/`.
2. Framework preset: Vite.
3. Environment variable: `VITE_API_BASE_URL=https://erp-crm-portal-p8ab.onrender.com`.

### Local Docker alternative
`docker-compose.yml` in the repo root spins up Postgres + backend + frontend together with a single `docker compose up --build`, useful for local demos or as a deployment template for any Docker-based host.

## 6. Assumptions

- One password (`Password@123`) is used for all seeded demo accounts — for grading convenience only; a real deployment should force a password reset.
- "Low stock alert" is a query flag (`current_stock <= min_stock_alert`), not an automated notification/email system.
- Customer `email` is optional per the spec; `mobile`, `name`, and `customer_type` are the minimum required fields.
- All authenticated roles can **view** customers/products/challans; only specific roles can **create/edit**: Admin/Sales manage customers and challans, Admin/Warehouse manage product master data, stock adjustments, and challan confirmation. Accounts currently has read-only access across modules (no write actions were specified for it in the case study).
- Challan editing (`PUT /challans/:id`) is only allowed while status is `Draft`, to keep Confirmed challans as an immutable record once stock has moved.

## 7. Known Limitations / Not Implemented

- No PDF export of invoices/challans (listed as a bonus item).
- No AWS S3 product image upload (listed as a bonus item).
- No GitHub Actions CI pipeline included (Docker setup is included; CI/CD wiring is not).
- No automated test suite (unit/integration tests) was included given the assignment's time constraints; manual verification is via the Postman collection.
- Editing a Draft challan's line items is supported by the API (`PUT /challans/:id`) but does not yet have a dedicated frontend screen — only creation, viewing, confirming, and cancelling are wired up in the UI.
