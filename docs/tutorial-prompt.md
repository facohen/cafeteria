# PROMPT PARA TUTORIAL DE VIBE CODING: SISTEMA DE GESTION DE CAFETERIA "BEAN THERE"

## OBJETIVO
Crear una aplicación fullstack completa en 20 minutos que demuestre desarrollo rápido y efectivo con Python FastAPI backend, SQLite database y React frontend con Vite.

---

## VERSIONES REQUERIDAS

| Herramienta | Versión | Notas |
|-------------|---------|-------|
| Python | 3.11+ | |
| FastAPI | latest | |
| Uvicorn | latest | |
| SQLAlchemy | latest | |
| Pydantic | v2 | model_dump(), from_attributes |
| Node.js | 18+ | |
| React | 18 | |
| Vite | 8+ | |
| TailwindCSS | **4.x** | Ver notas críticas abajo |
| @tailwindcss/postcss | latest | Plugin requerido para v4 |

---

## SETUP INICIAL DEL ENVIRONMENT

```bash
# Crear directorio del proyecto
mkdir bean-there && cd bean-there
mkdir backend frontend

# Backend setup
cd backend
python3 -m venv venv
source venv/bin/activate
pip install fastapi uvicorn sqlalchemy pydantic

# Frontend setup
cd ../frontend
npm create vite@latest . -- --template react
npm install
npm install -D tailwindcss @tailwindcss/postcss postcss autoprefixer
```

> ⚠️ **NO ejecutar** `npx tailwindcss init -p` — en Tailwind v4 la configuración es diferente.

---

## CONFIGURACIÓN CRÍTICA DE TAILWIND v4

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

> ⚠️ **NO usar** la sintaxis v3:
> ```css
> /* INCORRECTO en v4 — las clases arbitrarias no funcionarán */
> @tailwind base;
> @tailwind components;
> @tailwind utilities;
> ```

---

## FUNCIONALIDADES CRUD REQUERIDAS
Sistema debe manejar productos de cafetería con operaciones completas de crear, leer, actualizar y eliminar. Cada producto tiene nombre, precio, categoría, descripción y estado de disponibilidad. También gestionar categorías con nombre, descripción y color asignado.

## BACKEND FASTAPI ENDPOINTS
API debe proveer rutas para /api/products con GET y POST, /api/products/{id} con GET PUT DELETE, /api/categories con GET y POST, /api/categories/{id} con GET PUT DELETE. Usar SQLAlchemy ORM con SQLite database. Incluir CORS middleware para conectar con frontend.

## FRONTEND REACT COMPONENTS
Crear dashboard principal con navegación lateral (sidebar marrón oscuro `#4a2c17`), lista de productos en cards elegantes sobre fondo crema `#fdf6ee`, panel lateral deslizante para crear/editar (NO modal centrado), filtros por categoría como chips, indicadores de disponibilidad (punto verde/rojo). Usar TailwindCSS v4 con clases arbitrarias para colores personalizados.

## DATOS DE SEEDING AUTOMATICO
Precargar base de datos con productos demo: Espresso Clásico precio 2.50 categoría Espresso, Cappuccino Artesanal precio 4.20 categoría Espresso, Frappé de Vainilla precio 5.50 categoría Frappés, Croissant de Almendra precio 3.80 categoría Pasteles, Cheesecake de Frutos Rojos precio 4.90 categoría Pasteles, Sandwich Club precio 6.20 categoría Snacks marcado como no disponible, Matcha Latte precio 4.70 categoría Especiales, Cold Brew Tonic precio 3.90 categoría Especiales.

Categorías iniciales: Espresso `#6B3D20`, Frappés `#5B8BD0`, Pasteles `#9B7EC8`, Snacks `#C8A96A`, Especiales `#4A8C5C`.

## FLUJO DE DESARROLLO
Comenzar configurando proyecto y dependencies en 2 minutos. Desarrollar backend con modelos SQLAlchemy, endpoints FastAPI y seeding automático en 8 minutos. Crear frontend React con componentes, styling Tailwind y conexión API en 8 minutos. Finalizar con demo funcional mostrando todas las operaciones CRUD en 2 minutos.

## RESULTADO ESPERADO
Una aplicación web completa de gestión de cafetería con interfaz moderna (sidebar marrón, cards con bordes redondeados, badges de categorías con colores, panel lateral deslizante), operaciones CRUD funcionales, datos demo precargados y experiencia de usuario fluida, todo desarrollado en tiempo real durante 20 minutos de vibe coding.
