# CafeCito ☕ — Tutorial de Vibe Coding

> Construí una app fullstack de cafetería en 20 minutos. FastAPI + SQLite + React. Todo en español.

---

## Qué vamos a construir

Un sistema de gestión de cafetería llamado **CafeCito** con CRUD completo de productos y categorías, datos precargados y una UI moderna en colores café.

---

## Stack

- **Backend:** Python + FastAPI + SQLite (solo SQLite, sin Postgres)
- **Frontend:** React + Vite + TailwindCSS v4
- **ORM:** SQLAlchemy con Pydantic v2

---

## Setup rápido

```bash
# Proyecto
mkdir cafecito && cd cafecito && mkdir backend frontend

# Backend
cd backend && python3 -m venv venv && source venv/bin/activate
pip install fastapi uvicorn sqlalchemy pydantic

# Frontend
cd ../frontend
npm create vite@latest . -- --template react && npm install
npm install -D tailwindcss @tailwindcss/postcss postcss autoprefixer
```

> ⚠️ No usar `npx tailwindcss init -p` — Tailwind v4 es diferente.

**`postcss.config.js`**
```js
export default { plugins: { '@tailwindcss/postcss': {}, autoprefixer: {} } }
```

**`src/index.css`**
```css
@import "tailwindcss";
```

> ⚠️ No usar `@tailwind base/components/utilities` — eso es v3 y rompe las clases custom.

---

## Backend

- Modelos: `Categoria` (nombre, descripcion, color) y `Producto` (nombre, precio, descripcion, disponible, categoria_id)
- Base de datos: `sqlite:///./cafecito.db`
- Endpoints CRUD en `/api/products/` y `/api/categories/`
- CORS habilitado para `localhost:5173`
- Seed automático al iniciar si la DB está vacía

---

## Frontend

Sidebar marrón `#4a2c17` con título `☕ CafeCito`. Área principal con grid de cards sobre fondo crema. Panel deslizante desde la derecha para crear/editar (no modal).

**Componentes:** `Sidebar`, `ProductList`, `ProductCard`, `ProductPanel`, `CategoryList`, `CategoryPanel`, `api.js`

**Todo en español:** Productos, Categorías, Agregar, Guardar, Cancelar, Disponible, No disponible.

---

## Datos precargados

**Categorías:** Espresso `#6B3D20`, Frappés `#5B8BD0`, Pasteles `#9B7EC8`, Snacks `#C8A96A`, Especiales `#4A8C5C`

**Productos:** Espresso Clásico $2.50, Cappuccino Artesanal $4.20, Frappé de Vainilla $5.50, Croissant de Almendra $3.80, Cheesecake de Frutos Rojos $4.90, Sandwich Club $6.20 *(no disponible)*, Matcha Latte $4.70, Cold Brew Tonic $3.90

---

## Flujo (20 min)

1. **0–2 min** — Setup y dependencias
2. **2–10 min** — Backend: modelos, endpoints, seed
3. **10–18 min** — Frontend: componentes, estilos, conexión API
4. **18–20 min** — Demo en vivo con CRUD completo
