# Mini ERP + CRM Operations Portal

A small ERP/CRM system for a wholesale/distribution company: customers, products, stock, and sales challans, built for internal Sales / Warehouse / Accounts / Admin teams.

## Tech Stack

- **Backend**: Node.js, TypeScript, Express.js, PostgreSQL, Prisma ORM, JWT auth, Zod validation
- **Frontend**: React, TypeScript, Vite, React Router, Axios
- **Deployment target**: any free hosting (Render / Railway / Vercel / Neon / Supabase) — see [Deployment](#deployment)

## Project Structure

```
erp-crm/
├── backend/           # Express + TypeScript API
│   ├── prisma/
│   │   ├── schema.prisma   # DB schema (users, customers, products, stock, challans)
│   │   └── seed.ts         # Creates one test login per role
│   └── src/
│       ├── config/         # env loader, Prisma client singleton
│       ├── controllers/    # route handlers / business logic
│       ├── middleware/     # auth, validation, error handling
│       ├── routes/         # Express routers
│       ├── utils/          # JWT, password hashing, challan number generator, ApiError
│       └── validators/     # Zod schemas
├── frontend/          # React + TypeScript (Vite)
│   └── src/
│       ├── api/             # axios client + endpoint functions
│       ├── context/         # AuthContext
│       ├── pages/           # customers / products / challans / login / dashboard
│       └── routes/          # ProtectedRoute
└── postman_collection.json
```

## 1. Local Setup

### Prerequisites
- Node.js 18+
- A PostgreSQL database (local install, Docker, or a free cloud instance — see [Deployment](#deployment))

### Backend

```bash
cd backend
cp .env.example .env
# edit .env and set DATABASE_URL to your Postgres connection string, and a JWT_SECRET

npm install
npx prisma migrate dev --name init   # creates tables
npm run prisma:seed                  # creates one login per role
npm run dev                          # starts API on http://localhost:4000
```

Health check: `GET http://localhost:4000/health`

### Frontend

```bash
cd frontend
cp .env.example .env
# VITE_API_URL defaults to http://localhost:4000/api

npm install
npm run dev     # starts UI on http://localhost:5173
```

### Test Login Credentials (created by the seed script)

| Role      | Email                    | Password       |
|-----------|---------------------------|----------------|
| Admin     | admin@erp-crm.test        | Password123!   |
| Sales     | sales@erp-crm.test        | Password123!   |
| Warehouse | warehouse@erp-crm.test    | Password123!   |
| Accounts  | accounts@erp-crm.test     | Password123!   |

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

| Variable       | Description                  |
|----------------|-------------------------------|
| `VITE_API_URL` | Base URL of the backend API, e.g. `http://localhost:4000/api` |

Secrets are never committed — both `.env` files are git-ignored; only `.env.example` is checked in.

## 3. API Overview

All endpoints are prefixed with `/api` and (except `/auth/login`) require `Authorization: Bearer <token>`.

| Module    | Endpoints |
|-----------|-----------|
| Auth      | `POST /auth/login`, `GET /auth/me` |
| Customers | `GET /customers`, `POST /customers`, `GET /customers/:id`, `PATCH /customers/:id`, `POST /customers/:id/follow-up-notes` |
| Products  | `GET /products`, `POST /products`, `GET /products/:id`, `PATCH /products/:id`, `POST /products/:id/stock-movements` |
| Challans  | `GET /challans`, `POST /challans`, `GET /challans/:id`, `PATCH /challans/:id`, `POST /challans/:id/confirm`, `POST /challans/:id/cancel` |

List endpoints support `page`, `limit`, `search`, and relevant filters (`status`, `customerType`, `category`, `lowStockOnly`).

A ready-to-import **Postman collection** is at `postman_collection.json` (root of repo). It auto-captures the JWT and created IDs into collection variables as you run requests top to bottom.

## 4. Architecture & Key Business Logic

- **Auth**: JWT-based; role is embedded in the token payload. `authenticate` middleware verifies the token; `authorize(...roles)` middleware gates specific routes by role (e.g. only Admin/Warehouse can record stock movements).
- **Sales Challan → Stock deduction**: Confirming a challan and deducting stock happen inside a single Prisma `$transaction`. If any line item would push a product's stock negative, the entire transaction throws and rolls back — so a challan is never partially confirmed.
- **Product snapshots**: Each `ChallanItem` stores its own `productName`, `productSku`, and `unitPrice` at the moment the challan was created, independent of the live `Product` row. This keeps historical challans accurate even if a product is later renamed or repriced.
- **Stock movement log**: Every stock change (manual IN/OUT, challan confirm, challan cancel-restore) writes a `StockMovement` row with quantity, type, reason, and who performed it — giving a full audit trail per product.
- **Cancel semantics**: Cancelling a Draft challan has no stock impact (nothing was deducted yet). Cancelling a Confirmed challan restores the exact quantities it had deducted.

## 5. Deployment

AWS deployment is treated as a bonus per the assignment; this project defaults to **free-tier hosting**, which needs no cost:

| Layer     | Suggested provider |
|-----------|---------------------|
| Database  | [Neon](https://neon.tech) or [Supabase](https://supabase.com) (free Postgres) |
| Backend   | [Render](https://render.com) (Web Service, Node) |
| Frontend  | [Vercel](https://vercel.com) or [Netlify](https://netlify.com) |

### Backend (Render, example)
1. Push this repo to GitHub.
2. Render → New → Web Service → point at `backend/`.
3. Build command: `npm install && npx prisma generate && npm run build`
4. Start command: `npm run prisma:deploy && npm start`
5. Add the environment variables from the table above (`DATABASE_URL` from Neon/Supabase, a strong `JWT_SECRET`, `CORS_ORIGIN` set to your deployed frontend URL).

### Frontend (Vercel, example)
1. Import the repo, set root directory to `frontend/`.
2. Framework preset: Vite.
3. Environment variable: `VITE_API_URL=https://<your-backend>.onrender.com/api`.

### Local-only submission (if not deployed)
If deployment is skipped, provide: a working local setup (this README), a screen recording of the full flow (login → create customer → create product → create & confirm a challan → see stock reduce), the Postman collection, and this README.

## 6. Assumptions

- One password (`Password123!`) is used for all seeded demo accounts — for grading convenience only; a real deployment should force a password reset.
- "Low stock alert" is a UI/query flag (`currentStock <= minStockAlert`), not an automated notification/email system.
- Customer `email` is optional per the spec; `mobile` and `name` are the minimum required fields.
- All authenticated roles can **view** customers/products/challans; only specific roles can **create/edit** (Sales for CRM & Challans, Warehouse for Inventory, Admin for everything). Accounts role currently has read access across modules (no write actions were specified for it in the case study).
- Challan `PATCH` (editing items) is only allowed while status is `DRAFT`, to keep Confirmed challans as an immutable record once stock has moved.

## 7. Known Limitations / Not Implemented

- No PDF export of invoices/challans (listed as a bonus item).
- No AWS S3 product image upload (listed as a bonus item).
- No Docker / GitHub Actions CI setup included by default (bonus item — ask if you'd like this added).
- No automated test suite (unit/integration tests) was included given the assignment's time constraints; manual verification is via the Postman collection.
- Pagination/search on the low-stock filter is done in-memory after fetching matching rows (documented in code comments) rather than as a single SQL query, since Prisma's query builder doesn't support a field-to-field (`currentStock <= minStockAlert`) comparison without raw SQL — fine at this data scale, but would move to a raw query or a computed column at larger scale.
