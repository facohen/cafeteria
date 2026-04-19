# CafeCito — Diseño Técnico

**Fecha:** 2026-04-19  
**Stack:** FastAPI + SQLite (SQLAlchemy) + React/Vite  
**Idioma de interfaz:** Español

---

## Arquitectura general

Monorepo con dos procesos independientes en desarrollo:

- **Backend:** FastAPI en `localhost:8000`
- **Frontend:** Vite en `localhost:5173`, con proxy `/api/*` → `localhost:8000`

```
cafeteria/
  backend/
    main.py          # FastAPI app, CORS, startup hook
    database.py      # SQLAlchemy engine + session
    models.py        # ORM models
    schemas.py       # Pydantic schemas
    seed.py          # Datos iniciales (idempotente)
    routers/
      categories.py
      products.py
  frontend/
    src/
      App.jsx
      api.js
      components/
        Sidebar.jsx
        CategoryList.jsx
        ProductList.jsx
        ProductCard.jsx
        CategoryPanel.jsx
        ProductPanel.jsx
    vite.config.js
```

---

## Modelo de datos

### Categoria
| Campo | Tipo | Notas |
|---|---|---|
| id | integer | PK autoincrement |
| nombre | string | único |
| descripcion | string | |
| color | string | hex, ej. `#6F4E37` |

### Producto
| Campo | Tipo | Notas |
|---|---|---|
| id | integer | PK autoincrement |
| nombre | string | |
| precio | float | |
| descripcion | string | |
| disponible | boolean | default `true` |
| categoria_id | integer | FK → Categoria, nullable |

**Regla de eliminación:** No se puede eliminar una categoría que tenga productos asociados. El backend devuelve HTTP 400 con `{"detail": "No se puede eliminar una categoría con productos asociados."}`. El frontend muestra un diálogo de confirmación antes de intentar eliminar; si el backend responde con error, el mensaje se muestra dentro del mismo diálogo.

---

## API

### Categorías — `/api/categories`
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/` | Lista todas las categorías |
| POST | `/` | Crea una nueva categoría |
| PUT | `/{id}` | Edita una categoría existente |
| DELETE | `/{id}` | Elimina (error 400 si tiene productos) |

### Productos — `/api/products`
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/` | Lista todos (acepta `?categoria_id=` para filtrar) |
| POST | `/` | Crea un nuevo producto |
| PUT | `/{id}` | Edita un producto existente |
| DELETE | `/{id}` | Elimina un producto |

Errores de negocio: `{"detail": "mensaje en español"}`.

---

## Frontend

### Layout
Dos columnas fijas: sidebar oscuro (izquierda) + área principal (derecha).

### Sidebar
Navegación entre "Productos" y "Categorías". Estado activo resaltado visualmente.

### Vista Productos
- Chips de filtro por categoría en la parte superior
- Grilla de `ProductCard`
- Cada card: nombre, precio, badge con color de categoría, punto verde/rojo de disponibilidad
- Click en card → abre `ProductPanel` con datos del producto
- Botón "+" (esquina inferior derecha) → abre `ProductPanel` vacío

### Vista Categorías
- Lista de categorías con nombre, color y descripción
- Click en ítem → abre `CategoryPanel`
- Botón "+" → abre `CategoryPanel` vacío

### Paneles laterales
- Se deslizan desde la derecha sobre el área principal (no navegan)
- Contienen formulario de edición
- Botón "Eliminar" abre diálogo de confirmación
- Si el backend responde con error 400, el mensaje se muestra en el diálogo

### Estado global
Manejado en `App.jsx` con `useState`: vista activa, panel abierto, ítem seleccionado. Sin Redux ni Context API.

### Paleta de colores
Estética de cafetería: marrones, beige y dorado. Fondo principal crema cálido. Sidebar oscuro.

---

## Datos iniciales (seed)

Ejecutado automáticamente en `@app.on_event("startup")`. Idempotente: no inserta si ya existen categorías.

### Categorías
| Nombre | Color |
|---|---|
| Espresso | `#4A2C2A` |
| Frappés | `#A0522D` |
| Pasteles | `#D4A017` |
| Snacks | `#6B8E23` |
| Especiales | `#8B008B` |

### Productos
| Nombre | Categoría | Disponible |
|---|---|---|
| Café Americano | Espresso | ✓ |
| Cappuccino | Espresso | ✓ |
| Frappé de Caramelo | Frappés | ✓ |
| Frappé Moka | Frappés | ✓ |
| Medialunas | Pasteles | ✓ |
| Tarta de Ricota | Pasteles | ✓ |
| Sandwich Club | Snacks | ✗ |
| Especial de la Casa | Especiales | ✓ |

---

## Criterios de completitud

- La app corre localmente con `uvicorn` (backend) y `vite` (frontend)
- Los datos precargados aparecen al abrir por primera vez
- CRUD completo de productos y categorías sin errores
- Diseño refleja la estética descrita
- Toda la interfaz está en español
