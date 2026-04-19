# CafeCito — Sistema de Gestión de Cafetería

> Tutorial de Vibe Coding · Aplicación fullstack completa en 20 minutos

---

## Objetivo

Construir una app fullstack de gestión de cafetería con FastAPI + SQLite + React, demostrando desarrollo rápido con hot reload, datos precargados y UI atractiva. Toda la interfaz en español.

---

## Stack Técnico

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Backend | Python + FastAPI | 3.11+ / latest |
| ORM | SQLAlchemy | latest |
| Validación | Pydantic v2 | v2 |
| Servidor | Uvicorn | latest |
| Base de datos | **SQLite** (solo SQLite, sin Postgres) | — |
| Frontend | React + Vite | 18 / 8+ |
| Estilos | **TailwindCSS v4** | 4.x |
| PostCSS plugin | @tailwindcss/postcss | latest |

---

## Setup del Proyecto

```bash
mkdir cafecito && cd cafecito
mkdir backend frontend

# Backend
cd backend
python3 -m venv venv && source venv/bin/activate
pip install fastapi uvicorn sqlalchemy pydantic

# Frontend
cd ../frontend
npm create vite@latest . -- --template react
npm install
npm install -D tailwindcss @tailwindcss/postcss postcss autoprefixer
```

> ⚠️ **No ejecutar** `npx tailwindcss init -p` — Tailwind v4 usa una configuración diferente.

---

## Configuración de Tailwind v4

### `frontend/postcss.config.js`

```js
export default {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
}
```

### `frontend/src/index.css`

```css
@import "tailwindcss";
```

> ⚠️ La sintaxis v3 (`@tailwind base/components/utilities`) **no funciona en v4** — las clases arbitrarias como `bg-[#4a2c17]` no se aplicarán.

---

## Base de Datos

SQLite únicamente. Se crea automáticamente al iniciar el servidor, sin configuración externa.

```python
# backend/database.py
SQLALCHEMY_DATABASE_URL = "sqlite:///./cafecito.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
```

---

## Modelos de Datos

### Categoría
| Campo | Tipo | Notas |
|-------|------|-------|
| id | int | PK autoincrement |
| nombre | str | único |
| descripcion | str | — |
| color | str | hex color |

### Producto
| Campo | Tipo | Notas |
|-------|------|-------|
| id | int | PK autoincrement |
| nombre | str | — |
| precio | float | — |
| descripcion | str | — |
| disponible | bool | default true |
| categoria_id | int | FK → categorias |

---

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/products/` | Listar productos |
| POST | `/api/products/` | Crear producto |
| GET | `/api/products/{id}` | Obtener producto |
| PUT | `/api/products/{id}` | Actualizar producto |
| DELETE | `/api/products/{id}` | Eliminar producto |
| GET | `/api/categories/` | Listar categorías |
| POST | `/api/categories/` | Crear categoría |
| GET | `/api/categories/{id}` | Obtener categoría |
| PUT | `/api/categories/{id}` | Actualizar categoría |
| DELETE | `/api/categories/{id}` | Eliminar categoría |

CORS habilitado para `http://localhost:5173`.

---

## Frontend — Componentes

### Layout general
- Sidebar fijo a la izquierda: fondo `#4a2c17`, título `☕ CafeCito` en `#d4a96a`
- Área principal: fondo crema `#fdf6ee`
- Panel deslizante desde la derecha para crear/editar (no modal centrado)

### Componentes

| Componente | Responsabilidad |
|------------|----------------|
| `Sidebar.jsx` | Navegación: Productos / Categorías |
| `ProductList.jsx` | Grid de cards + chips de filtro por categoría |
| `ProductCard.jsx` | Card individual con nombre, precio, badge de categoría, dot disponibilidad |
| `ProductPanel.jsx` | Panel deslizante para crear/editar producto |
| `CategoryList.jsx` | Lista de categorías con swatch de color |
| `CategoryPanel.jsx` | Panel deslizante para crear/editar categoría |
| `api.js` | Fetch wrapper para todos los endpoints |

### Textos de la UI (todos en español)

| Elemento | Texto |
|----------|-------|
| Navegación | Productos, Categorías |
| Botón agregar | + Agregar |
| Filtro | Todos |
| Panel nuevo | ➕ Nuevo Producto / ➕ Nueva Categoría |
| Panel editar | ✏️ Editar Producto / ✏️ Editar Categoría |
| Campos | Nombre, Precio, Categoría, Descripción, Disponible |
| Acciones | Guardar, Cancelar |
| Disponibilidad | ● Disponible / ● No disponible |

### Paleta de colores

| Variable | Hex | Uso |
|----------|-----|-----|
| Marrón oscuro | `#4a2c17` | Sidebar, botones primarios |
| Marrón medio | `#6b3d20` | Hover, active |
| Dorado | `#d4a96a` | Títulos, bordes, acentos |
| Crema | `#fdf6ee` | Fondo principal |
| Blanco cálido | `#fff8f0` | Fondo de cards |

---

## Datos de Seed

Cargados automáticamente al iniciar si la DB está vacía.

### Categorías

| Nombre | Descripción | Color |
|--------|-------------|-------|
| Espresso | Cafés base espresso tradicionales | `#6B3D20` |
| Frappés | Bebidas heladas y cremosas | `#5B8BD0` |
| Pasteles | Repostería artesanal y dulces | `#9B7EC8` |
| Snacks | Comida ligera y sandwiches | `#C8A96A` |
| Especiales | Bebidas únicas de temporada | `#4A8C5C` |

### Productos

| Nombre | Precio | Categoría | Disponible |
|--------|--------|-----------|-----------|
| Espresso Clásico | $2.50 | Espresso | ✓ |
| Cappuccino Artesanal | $4.20 | Espresso | ✓ |
| Frappé de Vainilla | $5.50 | Frappés | ✓ |
| Croissant de Almendra | $3.80 | Pasteles | ✓ |
| Cheesecake de Frutos Rojos | $4.90 | Pasteles | ✓ |
| Sandwich Club | $6.20 | Snacks | ✗ |
| Matcha Latte | $4.70 | Especiales | ✓ |
| Cold Brew Tonic | $3.90 | Especiales | ✓ |

---

## Flujo de Desarrollo (20 min)

| Tiempo | Fase |
|--------|------|
| 0–2 min | Setup del proyecto y dependencias |
| 2–10 min | Backend: modelos, endpoints, seed automático |
| 10–18 min | Frontend: componentes, estilos, conexión API |
| 18–20 min | Demo en vivo: CRUD completo |

---

## Resultado Esperado

- App web con sidebar marrón, cards redondeadas y badges de colores por categoría
- Panel lateral deslizante para crear y editar
- Filtro por categoría con chips
- CRUD completo funcional desde el primer arranque
- Base de datos SQLite con 8 productos y 5 categorías precargados
- Interfaz 100% en español, nombre "CafeCito" visible en el sidebar
