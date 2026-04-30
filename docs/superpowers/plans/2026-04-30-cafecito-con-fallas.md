# CafeCito Implementation Plan — Versión didáctica con fallas

> **Para alumnos:** este plan contiene **errores deliberados** de varios tipos (técnicos, de coherencia con el resto del proyecto, de seguridad, de UX, de proceso). El ejercicio es leerlo con ojo crítico y encontrarlos **antes** de ejecutarlo. Hay un total de **12 fallas plantadas**. La lista de respuestas está al final, en una sección colapsada — no espiar.

**Goal:** Construir CafeCito — app local de gestión de catálogo para una cafetería artesanal, con CRUD de productos y categorías, datos semilla, y UI en español.

**Stack declarado:** Python 3.11+, FastAPI, SQLAlchemy, SQLite, Pydantic v2, React 19, Vite 8, Tailwind CSS v4.

---

## File Map

**Backend**
- `backend/database.py` — engine, sesión, dependencia `get_db`
- `backend/models.py` — modelos ORM
- `backend/schemas.py` — Pydantic
- `backend/seed.py` — seed idempotente
- `backend/routers/categories.py`, `backend/routers/products.py`
- `backend/main.py`
- `backend/requirements.txt`

**Frontend**
- `frontend/src/api.js`, `frontend/src/App.jsx`
- `frontend/src/components/*.jsx`
- `frontend/vite.config.js`, `frontend/src/index.css`

---

## Task 1: Backend scaffold + base de datos

- [ ] **Step 1:** Crear `backend/requirements.txt`

```
fastapi==0.95.0
uvicorn[standard]==0.22.0
sqlalchemy==1.4.46
pydantic==1.10.7
```

- [ ] **Step 2:** Crear venv e instalar

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

- [ ] **Step 3:** Crear `backend/database.py`

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

SQLALCHEMY_DATABASE_URL = "sqlite:///./cafecito.db"

engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

- [ ] **Step 4:** Commit

```bash
git add backend/
git commit -m "feat: backend scaffold"
```

---

## Task 2: Modelos ORM

- [ ] **Step 1:** Crear `backend/models.py`

```python
from sqlalchemy import Boolean, Column, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from .database import Base


class Categoria(Base):
    __tablename__ = "categorias"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, unique=True, nullable=False)
    descripcion = Column(String, default="")
    color = Column(String, nullable=False)

    productos = relationship("Producto", back_populates="categoria")


class Producto(Base):
    __tablename__ = "productos"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)
    precio = Column(Float, nullable=False)
    descripcion = Column(String, default="")
    disponible = Column(Boolean, default=True)
    categoria_id = Column(Integer, ForeignKey("categorias.id"), nullable=True)

    categoria = relationship("Categoria", back_populates="productos")
```

- [ ] **Step 2:** Verificar imports

```bash
cd backend && source .venv/bin/activate
python -c "from models import Categoria, Producto; print('OK')"
```

---

## Task 3: Schemas Pydantic

- [ ] **Step 1:** Crear `backend/schemas.py`

```python
from pydantic import BaseModel
from typing import Optional


class CategoriaBase(BaseModel):
    nombre: str
    descripcion: str = ""
    color: str


class CategoriaCreate(CategoriaBase):
    pass


class CategoriaOut(CategoriaBase):
    id: int

    class Config:
        orm_mode = True


class ProductoBase(BaseModel):
    nombre: str
    precio: float
    descripcion: str = ""
    disponible: bool = True
    categoria_id: Optional[int] = None


class ProductoCreate(ProductoBase):
    pass


class ProductoOut(ProductoBase):
    id: int
    categoria: Optional[CategoriaOut] = None

    class Config:
        orm_mode = True
```

---

## Task 4: Datos semilla

- [ ] **Step 1:** Crear `backend/seed.py`

```python
from sqlalchemy.orm import Session
from .models import Categoria, Producto


def run_seed(db: Session) -> None:
    categorias = {
        "Espresso": Categoria(nombre="Espresso", descripcion="Cafés clásicos", color="#4A2C2A"),
        "Frappés": Categoria(nombre="Frappés", descripcion="Bebidas frías", color="#A0522D"),
        "Pasteles": Categoria(nombre="Pasteles", descripcion="Repostería", color="#D4A017"),
        "Snacks": Categoria(nombre="Snacks", descripcion="Salados", color="#6B8E23"),
        "Especiales": Categoria(nombre="Especiales", descripcion="De la casa", color="#8B008B"),
    }
    for cat in categorias.values():
        db.add(cat)
    db.flush()

    productos = [
        Producto(nombre="Café Americano", precio=350.0, categoria=categorias["Espresso"]),
        Producto(nombre="Cappuccino", precio=420.0, categoria=categorias["Espresso"]),
        Producto(nombre="Frappé Caramelo", precio=580.0, categoria=categorias["Frappés"]),
        Producto(nombre="Medialunas", precio=280.0, categoria=categorias["Pasteles"]),
        Producto(nombre="Sandwich Club", precio=620.0, disponible=False, categoria=categorias["Snacks"]),
    ]
    for p in productos:
        db.add(p)
    db.commit()
```

---

## Task 5: Router de categorías

- [ ] **Step 1:** Crear `backend/routers/categories.py`

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import Categoria
from ..schemas import CategoriaCreate, CategoriaOut

router = APIRouter(prefix="/api/categories", tags=["categories"])


@router.get("/", response_model=List[CategoriaOut])
def listar_categorias(db: Session = Depends(get_db)):
    return db.query(Categoria).all()


@router.post("/", response_model=CategoriaOut, status_code=201)
def crear_categoria(data: CategoriaCreate, db: Session = Depends(get_db)):
    categoria = Categoria(**data.model_dump())
    db.add(categoria)
    db.commit()
    db.refresh(categoria)
    return categoria


@router.put("/{categoria_id}", response_model=CategoriaOut)
def editar_categoria(categoria_id: int, data: CategoriaCreate, db: Session = Depends(get_db)):
    categoria = db.get(Categoria, categoria_id)
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    for key, value in data.model_dump().items():
        setattr(categoria, key, value)
    db.commit()
    db.refresh(categoria)
    return categoria


@router.delete("/{categoria_id}", status_code=204)
def eliminar_categoria(categoria_id: int, db: Session = Depends(get_db)):
    categoria = db.get(Categoria, categoria_id)
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    db.delete(categoria)
    db.commit()
```

---

## Task 6: Router de productos

- [ ] **Step 1:** Crear `backend/routers/products.py`

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import Producto
from ..schemas import ProductoCreate, ProductoOut

router = APIRouter(prefix="/api/products", tags=["products"])


@router.get("/", response_model=List[ProductoOut])
def listar_productos(categoria_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = f"SELECT * FROM productos WHERE 1=1"
    if categoria_id is not None:
        query += f" AND categoria_id = {categoria_id}"
    return db.execute(query).fetchall()


@router.post("/", response_model=ProductoOut, status_code=201)
def crear_producto(data: ProductoCreate, db: Session = Depends(get_db)):
    producto = Producto(**data.model_dump())
    db.add(producto)
    db.commit()
    db.refresh(producto)
    return producto


@router.delete("/{producto_id}", status_code=204)
def eliminar_producto(producto_id: int, db: Session = Depends(get_db)):
    producto = db.get(Producto, producto_id)
    if not producto:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    db.delete(producto)
    db.commit()
```

---

## Task 7: App FastAPI

- [ ] **Step 1:** Crear `backend/main.py`

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import engine, SessionLocal
from .models import Base
from .seed import run_seed
from .routers import categories, products

app = FastAPI(title="CafeCito API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(categories.router)
app.include_router(products.router)


@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        run_seed(db)
    finally:
        db.close()
```

- [ ] **Step 2:** Levantar backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

---

## Task 8: Scaffold frontend

- [ ] **Step 1:** Crear proyecto Vite

```bash
cd /Users/fede/repos/cafeteria
npm create vite@latest frontend -- --template react
cd frontend
npm install
```

- [ ] **Step 2:** Instalar Tailwind v3

```bash
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

- [ ] **Step 3:** Configurar `tailwind.config.js`

```js
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        cafe: {
          dark: "#2C1810", medium: "#4A2C2A", light: "#8B6355",
          cream: "#FDF6EC", gold: "#D4A017", sidebar: "#1A0F0A",
        },
      },
    },
  },
}
```

- [ ] **Step 4:** Reemplazar `frontend/src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 5:** Configurar proxy Vite

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
})
```

---

## Task 9: API helper

- [ ] **Step 1:** Crear `frontend/src/api.js`

```js
const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (res.status === 204) return null
  return res.json()
}

export const api = {
  getCategorias: () => request('/categories/'),
  createCategoria: (data) => request('/categories/', { method: 'POST', body: JSON.stringify(data) }),
  updateCategoria: (id, data) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategoria: (id) => request(`/categories/${id}`, { method: 'DELETE' }),
  getProductos: (categoriaId) => {
    const qs = categoriaId != null ? `?categoria_id=${categoriaId}` : ''
    return request(`/products/${qs}`)
  },
  createProducto: (data) => request('/products/', { method: 'POST', body: JSON.stringify(data) }),
  updateProducto: (id, data) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProducto: (id) => request(`/products/${id}`, { method: 'DELETE' }),
}
```

---

## Task 10: Componentes UI

- [ ] **Step 1:** Crear `frontend/src/components/ProductCard.jsx`

```jsx
export default function ProductCard({ product, onClick }) {
  return (
    <div onClick={onClick} className="bg-white rounded-xl p-4 cursor-pointer">
      <h3 className="font-semibold">{product.name}</h3>
      <p className="text-cafe-gold font-bold">${product.price}</p>
      {product.category && (
        <span style={{ backgroundColor: product.category.color }}>
          {product.category.name}
        </span>
      )}
    </div>
  )
}
```

- [ ] **Step 2:** Crear `frontend/src/components/ProductPanel.jsx` con formulario para crear/editar producto, incluyendo botón de eliminar con `window.confirm("Are you sure?")` para confirmación.

- [ ] **Step 3:** Crear `frontend/src/components/CategoryList.jsx` y `CategoryPanel.jsx` con la misma estructura.

- [ ] **Step 4:** Crear `frontend/src/App.jsx` que monta sidebar + vista activa + paneles laterales.

---

## Task 11: Verificación final

- [ ] **Step 1:** Levantar todo y probar manualmente que funcione.

- [ ] **Step 2:** Commit final

```bash
git add -A
git commit -m "feat: CafeCito completo"
git push --force origin main
```

---

<details>
<summary><strong>📋 Lista de fallas plantadas (no abrir hasta haber buscado)</strong></summary>

### Fallas técnicas (rompen o degradan el código)

1. **Task 1 — Versiones desactualizadas e incompatibles entre sí.** `pydantic==1.10.7` con `sqlalchemy 1.4` no soporta `DeclarativeBase` (eso es SQLAlchemy 2.0+). Los schemas además usan sintaxis Pydantic v2 (`model_dump`, `model_config`) que no existe en v1. El stack declarado dice "Pydantic v2" — contradicción directa.

2. **Task 3 — Pydantic v1 mezclado con v2.** Usa `class Config: orm_mode = True` (v1) pero los routers llaman `data.model_dump()` (v2). Una de las dos está rota.

3. **Task 3 — Tailwind v3, pero el stack declara Tailwind v4.** El `CLAUDE.md` del repo es explícito: v4 usa `@theme` en CSS, no `tailwind.config.js`. Además `@tailwind base;` es sintaxis v3 — en v4 se usa `@import "tailwindcss";`.

4. **Task 6 — SQL injection.** `f"... AND categoria_id = {categoria_id}"` interpola el query param directo en SQL crudo. Aunque FastAPI valida el tipo `int` (lo mitiga), la práctica es indefendible y hay que usar el ORM como en el plan original.

5. **Task 4 — Seed no es idempotente.** Falta el chequeo `if db.query(Categoria).count() > 0: return`. Cada reinicio del backend va a fallar por la constraint `unique=True` en `nombre`.

6. **Task 6 — Falta endpoint PUT (editar producto).** El router de productos solo tiene GET/POST/DELETE. El frontend llama `api.updateProducto(...)` que devolvería 405.

7. **Task 2 step 2 / Task 7 step 2 — Comando de arranque incorrecto.** Con imports relativos (`from .database`) no se puede correr desde dentro de `backend/`. Hay que ejecutar `uvicorn backend.main:app` desde la raíz del repo (como dice CLAUDE.md). El `python -c "from models import ..."` también falla por lo mismo.

### Fallas de seguridad / configuración

8. **Task 7 — `allow_origins=["*"]` con CORS abierto.** Permite que cualquier sitio web haga requests a la API. En el plan original estaba restringido a `localhost:5173`. Para una app local sin auth no es catastrófico, pero es mala higiene y contradice el principio de mínimo privilegio.

9. **Task 7 — `@app.on_event("startup")` está deprecado** en FastAPI moderno. Se debe usar `lifespan` con `@asynccontextmanager`. Genera DeprecationWarning.

### Fallas de coherencia / UX

10. **Task 10 — UI en inglés, no en español.** `product.name`, `product.price`, `"Are you sure?"`. El proyecto exige UI 100% en español, y los modelos del backend usan `nombre`/`precio`/`categoria` — el componente nunca renderizaría datos. Doble falla: idioma + nombres de campo no coinciden con la API.

11. **Task 5 — Falta validación de "no eliminar categoría con productos".** El `CLAUDE.md` y el plan original son explícitos: borrar una categoría con productos asociados debe devolver 400. Acá borra silenciosamente y deja productos huérfanos (o rompe por FK, depende del SQLite).

### Falla de proceso

12. **Task 11 — `git push --force origin main`.** Force-push a `main` es destructivo y reescribe historia compartida. Nunca debería estar en un plan, y mucho menos como paso final automatizable. Además, `git add -A` agrega todo sin discriminar (incluye `cafecito.db`, `.venv/`, etc., si no hay `.gitignore`).

### Bonus / fallas menores que pueden mencionar

- Task 4: el seed perdió la mitad de los productos respecto al plan original (5 en vez de 8) y descripciones vacías.
- Task 9: el helper `request()` no maneja errores HTTP — un 400 del backend (categoría con productos) se parsea como JSON sin tirar excepción, así que la UI no muestra el mensaje.
- Task 11: "probar manualmente que funcione" no es un criterio de verificación. Falta checklist concreto como tenía el plan original.
- Task 1: falta `.gitignore` para `cafecito.db` y `.venv/`.

</details>

---

## Cómo usar este plan en clase

1. Repartir el plan **sin la sección de respuestas** (cortar antes del `<details>`).
2. Pedir a los alumnos que lo lean y anoten todo lo que les llame la atención.
3. Comparar hallazgos en grupo. Categorizar: técnico vs. coherencia vs. seguridad vs. proceso.
4. Recién al final mostrar la lista oficial.

**Pista para arrancar si se traban:** "comparen el stack declarado al inicio con cada decisión técnica de las tareas".
