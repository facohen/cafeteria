# Bean There — Cafeteria Management App Design

**Date:** 2026-04-18

## Overview

A fullstack cafeteria management app for demo/tutorial purposes. Built with FastAPI + SQLite backend and React + Vite + TailwindCSS frontend. Auto-seeded with demo data on startup. Supports full CRUD for products and categories.

**Versiones probadas y validadas:**
- Python 3.11+
- FastAPI, Uvicorn, SQLAlchemy, Pydantic (latest)
- Node 18+, React 18, Vite 8
- **TailwindCSS 4.x** — requiere `@tailwindcss/postcss` como plugin de PostCSS y `@import "tailwindcss"` en el CSS (NO usar `@tailwind base/components/utilities` que es sintaxis v3)

---

## Architecture

```
bean-there/
├── backend/
│   ├── main.py          # FastAPI app, CORS, startup seed
│   ├── database.py      # SQLite engine + session factory
│   ├── models.py        # SQLAlchemy ORM models
│   ├── schemas.py       # Pydantic request/response models
│   └── routers/
│       ├── products.py  # /api/products CRUD
│       └── categories.py # /api/categories CRUD
└── frontend/
    ├── src/
    │   ├── App.jsx           # Layout shell: sidebar + main area
    │   ├── api.js            # Fetch wrapper for all API calls
    │   └── components/
    │       ├── ProductList.jsx   # Card grid + category filter
    │       ├── ProductPanel.jsx  # Slide-in side panel (create/edit)
    │       └── CategoryList.jsx  # Category list view
    └── vite.config.js    # Proxy /api to backend :8000
```

---

## Backend

### Models

**Category**
- `id` (int, PK)
- `name` (str, unique)
- `description` (str)
- `color` (str)

**Product**
- `id` (int, PK)
- `name` (str)
- `price` (float)
- `description` (str)
- `available` (bool, default true)
- `category_id` (FK -> Category)

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/products` | List all products (with category info) |
| POST | `/api/products` | Create product |
| GET | `/api/products/{id}` | Get single product |
| PUT | `/api/products/{id}` | Update product |
| DELETE | `/api/products/{id}` | Delete product |
| GET | `/api/categories` | List all categories |
| POST | `/api/categories` | Create category |
| GET | `/api/categories/{id}` | Get single category |
| PUT | `/api/categories/{id}` | Update category |
| DELETE | `/api/categories/{id}` | Delete category |

### Seed Data

Seeded automatically on startup if DB is empty.

**Categories:** Espresso (brown), Frappés (blue), Pasteles (purple), Snacks (sand), Especiales (green)

**Products:**
- Espresso Clásico — $2.50 — Espresso — available
- Cappuccino Artesanal — $4.20 — Espresso — available
- Frappé de Vainilla — $5.50 — Frappés — available
- Croissant de Almendra — $3.80 — Pasteles — available
- Cheesecake de Frutos Rojos — $4.90 — Pasteles — available
- Sandwich Club — $6.20 — Snacks — unavailable
- Matcha Latte — $4.70 — Especiales — available
- Cold Brew Tonic — $3.90 — Especiales — available

---

## Frontend

### Layout

- **Sidebar** (dark brown `#4a2c17`, gold accents `#d4a96a`): app name + nav links (Products, Categories)
- **Main area**: card grid or category list depending on active nav item
- **Side panel**: slides in from right for create/edit, keeps card grid visible behind it

### ProductList

- Card grid on warm cream background
- Each card: name, price, category badge (colored per category), availability dot (green/red)
- Category filter chips at top
- "Add Product" button opens side panel

### ProductPanel (slide-in)

- Fields: name, price, category (dropdown), description, available (toggle)
- Save / Cancel buttons
- Used for both create (empty) and edit (pre-filled)

### CategoryList

- Simple list: name, color swatch, description, edit/delete actions
- "Add Category" button opens side panel

### api.js

Thin fetch wrapper with base URL `/api`. Named functions for all CRUD operations.

---

## Data Flow

1. App loads → fetches categories + products
2. User clicks Add or edit icon → side panel opens
3. On save → POST or PUT → refetch list → panel closes
4. On delete → DELETE → refetch list

---

## Styling

- Palette: dark brown `#4a2c17`, gold `#d4a96a`, cream `#fdf6ee`
- Category badge colors: Espresso (brown), Frappés (blue), Pasteles (purple), Snacks (sand), Especiales (green)
- TailwindCSS 4.x con clases arbitrarias (`bg-[#4a2c17]`, `text-[#d4a96a]`, etc.)
- `index.css`: `@import "tailwindcss"` (sintaxis v4, NO `@tailwind base/components/utilities`)
- `postcss.config.js`: plugin `'@tailwindcss/postcss': {}` (NO `tailwindcss: {}`)

---

## Out of Scope

- Authentication
- Orders / POS
- Image uploads
- Pagination
