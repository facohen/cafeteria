CafeCito — spec

Producto
- App interna de gestión de catálogo para una cafetería artesanal
- Sin autenticación, sin usuarios ni roles
- UI 100% en español

Stack
- Backend: FastAPI + SQLAlchemy 2.0 + SQLite + Pydantic v2
- Frontend: React 19 + Vite 8 + Tailwind CSS v4
- Backend en :8000, frontend en :5173
- Proxy Vite: /api → :8000

Modelo
- Categoria: id, nombre (único, 1..80), descripcion (opcional, ≤300), color (hex `^#[0-9a-fA-F]{6}$`, default `#cccccc`)
- Producto: id, nombre (1..120), precio (≥ 0), descripcion (opcional, ≤500), disponible (bool, default true), categoria_id (nullable)
- Una categoría tiene 0..N productos; un producto pertenece a 0..1 categoría

Schemas (Pydantic)
- Separados por operación: `CategoriaCreate` / `CategoriaUpdate` / `CategoriaRead`, idem `Producto*`
- `*Update`: todos los campos opcionales (semántica PATCH aunque el verbo sea PUT)
- `ProductoRead` incluye `categoria: CategoriaRead | null` anidada

API (prefijo /api)
- GET /categories/ — lista (200)
- POST /categories/ — crea (201)
- PUT /categories/{id} — edita parcial (200)
- DELETE /categories/{id} — borra (204; 400 si tiene productos asociados)
- GET /products/?categoria_id= — lista; `categoria_id=null` filtra sin categoría
- POST /products/ — crea (201)
- PUT /products/{id} — edita parcial (200)
- DELETE /products/{id} — borra (204)
- POST/PUT de producto devuelven el `ProductoRead` con categoría anidada
- 404 si no existe; 400 para reglas de negocio; 422 para validación
- Errores siempre con forma `{ "detail": "<mensaje en español>" }`
- Handler global para `RequestValidationError`: traduce el primer error a un mensaje en español y devuelve 422 con `{ "detail": "<mensaje>" }`

Reglas
- Seed idempotente por nombre: upsert de categorías y productos del seed; no toca registros existentes ni recrea los borrados a propósito (el upsert se hace por nombre, así que si el usuario los borró, vuelven al reiniciar — aceptable para seed inicial)
- No se borra una categoría con productos asociados (400, mensaje en español)
- Producto admite `categoria_id` null
- CORS restringido a `http://localhost:5173` y `http://127.0.0.1:5173`

Seed inicial
- 5 categorías: Espresso, Frappés, Pasteles, Snacks, Especiales (nombres fijos, idempotentes)
- 8 productos repartidos, determinísticos (mismo nombre y categoría siempre); al menos uno con `disponible: false`

Frontend
- Sidebar (Productos / Categorías) + vista central + panel lateral CRUD
- Estado con `useState` + `useEffect`, sin router ni context
- Confirmación previa al borrar
- Errores del backend (`detail`) visibles en el panel donde se originaron
- Campos en español: nombre, precio, descripcion, disponible, categoria

Aceptación
- Arranque inicial: 5 categorías y 8 productos visibles
- CRUD completo de productos y categorías desde la UI
- Borrar categoría con productos asociados → 400 con `detail` en español dentro del panel
- Crear producto con `precio` negativo → 422 con `detail` en español dentro del panel
- Crear categoría con `color` inválido → 422 con `detail` en español
- UI sin textos en inglés (incluidos los errores de validación)
- Al menos un producto marcado como "No disponible"
- Reiniciar backend no duplica seed (idempotencia por nombre)
- Producto sin categoría se lista y se puede filtrar con `categoria_id=null`
- DELETE devuelve 204 sin cuerpo
- CORS rechaza orígenes ajenos a :5173
