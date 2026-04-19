# Bean There Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fullstack cafeteria management app with FastAPI backend and React frontend, auto-seeded with demo data, supporting full CRUD for products and categories.

**Architecture:** FastAPI serves a REST API at `/api` backed by SQLite via SQLAlchemy ORM. React + Vite frontend proxies `/api` to the backend and renders a sidebar layout with a card grid and slide-in side panel.

**Tech Stack:** Python 3.11+, FastAPI, SQLAlchemy, SQLite, Pydantic v2, Uvicorn, Node 18+, React 18, Vite, TailwindCSS 3

---

## File Map

```
backend/
  main.py          — FastAPI app, CORS, startup seed hook
  database.py      — SQLite engine, SessionLocal, Base
  models.py        — Category and Product ORM models
  schemas.py       — Pydantic schemas for request/response
  seed.py          — Seed data function called on startup
  routers/
    __init__.py
    categories.py  — /api/categories CRUD router
    products.py    — /api/products CRUD router

frontend/
  vite.config.js   — Proxy /api → http://localhost:8000
  tailwind.config.js
  postcss.config.js
  index.html
  src/
    main.jsx
    App.jsx              — Sidebar layout + view switcher
    api.js               — Fetch wrapper for all API calls
    components/
      Sidebar.jsx        — Navigation sidebar
      ProductList.jsx    — Card grid + category filter chips
      ProductCard.jsx    — Single product card
      ProductPanel.jsx   — Slide-in panel (create/edit product)
      CategoryList.jsx   — Category list view
      CategoryPanel.jsx  — Slide-in panel (create/edit category)
```

---

## Task 1: Backend scaffold

**Files:**
- Create: `backend/database.py`
- Create: `backend/models.py`
- Create: `backend/schemas.py`

- [ ] **Step 1: Create backend directory and virtual environment**

```bash
cd /Users/fede/repos/cafeteria
mkdir -p backend/routers
cd backend
python3 -m venv venv
source venv/bin/activate
pip install fastapi uvicorn sqlalchemy pydantic
```

- [ ] **Step 2: Create `backend/database.py`**

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

SQLALCHEMY_DATABASE_URL = "sqlite:///./bean_there.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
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

- [ ] **Step 3: Create `backend/models.py`**

```python
from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    description = Column(String, default="")
    color = Column(String, default="#8B5E3C")

    products = relationship("Product", back_populates="category")

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    description = Column(String, default="")
    available = Column(Boolean, default=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)

    category = relationship("Category", back_populates="products")
```

- [ ] **Step 4: Create `backend/schemas.py`**

```python
from pydantic import BaseModel
from typing import Optional

class CategoryBase(BaseModel):
    name: str
    description: str = ""
    color: str = "#8B5E3C"

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(CategoryBase):
    name: Optional[str] = None

class CategoryOut(CategoryBase):
    id: int
    model_config = {"from_attributes": True}

class ProductBase(BaseModel):
    name: str
    price: float
    description: str = ""
    available: bool = True
    category_id: Optional[int] = None

class ProductCreate(ProductBase):
    pass

class ProductUpdate(ProductBase):
    name: Optional[str] = None
    price: Optional[float] = None

class ProductOut(ProductBase):
    id: int
    category: Optional[CategoryOut] = None
    model_config = {"from_attributes": True}
```

- [ ] **Step 5: Commit**

```bash
cd /Users/fede/repos/cafeteria
git init
git add backend/database.py backend/models.py backend/schemas.py
git commit -m "feat: backend data models and schemas"
```

---

## Task 2: Seed data

**Files:**
- Create: `backend/seed.py`

- [ ] **Step 1: Create `backend/seed.py`**

```python
from models import Category, Product
from database import SessionLocal

CATEGORIES = [
    {"name": "Espresso", "description": "Cafés base espresso tradicionales", "color": "#6B3D20"},
    {"name": "Frappés", "description": "Bebidas heladas y cremosas", "color": "#5B8BD0"},
    {"name": "Pasteles", "description": "Repostería artesanal y dulces", "color": "#9B7EC8"},
    {"name": "Snacks", "description": "Comida ligera y sandwiches", "color": "#C8A96A"},
    {"name": "Especiales", "description": "Bebidas únicas de temporada", "color": "#4A8C5C"},
]

PRODUCTS = [
    {"name": "Espresso Clásico", "price": 2.50, "description": "Café espresso clásico", "available": True, "category": "Espresso"},
    {"name": "Cappuccino Artesanal", "price": 4.20, "description": "Cappuccino con leche artesanal", "available": True, "category": "Espresso"},
    {"name": "Frappé de Vainilla", "price": 5.50, "description": "Frappé cremoso de vainilla", "available": True, "category": "Frappés"},
    {"name": "Croissant de Almendra", "price": 3.80, "description": "Croissant relleno de almendra", "available": True, "category": "Pasteles"},
    {"name": "Cheesecake de Frutos Rojos", "price": 4.90, "description": "Cheesecake con frutos rojos frescos", "available": True, "category": "Pasteles"},
    {"name": "Sandwich Club", "price": 6.20, "description": "Sandwich club clásico", "available": False, "category": "Snacks"},
    {"name": "Matcha Latte", "price": 4.70, "description": "Latte de matcha japonés", "available": True, "category": "Especiales"},
    {"name": "Cold Brew Tonic", "price": 3.90, "description": "Cold brew con tónica", "available": True, "category": "Especiales"},
]

def seed_db():
    db = SessionLocal()
    try:
        if db.query(Category).count() > 0:
            return
        cats = {}
        for c in CATEGORIES:
            cat = Category(**c)
            db.add(cat)
            db.flush()
            cats[cat.name] = cat.id
        for p in PRODUCTS:
            cat_name = p.pop("category")
            product = Product(**p, category_id=cats.get(cat_name))
            db.add(product)
        db.commit()
    finally:
        db.close()
```

- [ ] **Step 2: Commit**

```bash
git add backend/seed.py
git commit -m "feat: seed data for categories and products"
```

---

## Task 3: Categories router

**Files:**
- Create: `backend/routers/__init__.py`
- Create: `backend/routers/categories.py`

- [ ] **Step 1: Create `backend/routers/__init__.py`**

```python
```
(empty file)

- [ ] **Step 2: Create `backend/routers/categories.py`**

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Category
from schemas import CategoryCreate, CategoryUpdate, CategoryOut

router = APIRouter(prefix="/api/categories", tags=["categories"])

@router.get("/", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    return db.query(Category).all()

@router.post("/", response_model=CategoryOut, status_code=201)
def create_category(data: CategoryCreate, db: Session = Depends(get_db)):
    cat = Category(**data.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat

@router.get("/{category_id}", response_model=CategoryOut)
def get_category(category_id: int, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    return cat

@router.put("/{category_id}", response_model=CategoryOut)
def update_category(category_id: int, data: CategoryUpdate, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    return cat

@router.delete("/{category_id}", status_code=204)
def delete_category(category_id: int, db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(cat)
    db.commit()
```

- [ ] **Step 3: Commit**

```bash
git add backend/routers/__init__.py backend/routers/categories.py
git commit -m "feat: categories CRUD router"
```

---

## Task 4: Products router

**Files:**
- Create: `backend/routers/products.py`

- [ ] **Step 1: Create `backend/routers/products.py`**

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Product
from schemas import ProductCreate, ProductUpdate, ProductOut

router = APIRouter(prefix="/api/products", tags=["products"])

@router.get("/", response_model=list[ProductOut])
def list_products(db: Session = Depends(get_db)):
    return db.query(Product).all()

@router.post("/", response_model=ProductOut, status_code=201)
def create_product(data: ProductCreate, db: Session = Depends(get_db)):
    product = Product(**data.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product

@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.put("/{product_id}", response_model=ProductOut)
def update_product(product_id: int, data: ProductUpdate, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(product, k, v)
    db.commit()
    db.refresh(product)
    return product

@router.delete("/{product_id}", status_code=204)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(product)
    db.commit()
```

- [ ] **Step 2: Commit**

```bash
git add backend/routers/products.py
git commit -m "feat: products CRUD router"
```

---

## Task 5: FastAPI main app

**Files:**
- Create: `backend/main.py`

- [ ] **Step 1: Create `backend/main.py`**

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from seed import seed_db
from routers import categories, products

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Bean There API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    seed_db()

app.include_router(categories.router)
app.include_router(products.router)
```

- [ ] **Step 2: Start backend and verify it works**

```bash
cd /Users/fede/repos/cafeteria/backend
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

Open http://localhost:8000/api/products in browser — should return 8 products as JSON.
Open http://localhost:8000/api/categories — should return 5 categories.

- [ ] **Step 3: Commit**

```bash
git add backend/main.py
git commit -m "feat: FastAPI app with CORS and startup seed"
```

---

## Task 6: Frontend scaffold

**Files:**
- Create: `frontend/` (via Vite)
- Modify: `frontend/vite.config.js`
- Modify: `frontend/tailwind.config.js`

- [ ] **Step 1: Create Vite React project**

```bash
cd /Users/fede/repos/cafeteria
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install -D tailwindcss @tailwindcss/postcss postcss autoprefixer
```

> **Nota:** `npm install -D tailwindcss` instala Tailwind v4. NO ejecutar `npx tailwindcss init -p` — en v4 la config es diferente.

- [ ] **Step 2: Create `frontend/postcss.config.js`**

```js
export default {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
}
```

> En Tailwind v4 el plugin de PostCSS es `@tailwindcss/postcss`, NO `tailwindcss`.

- [ ] **Step 3: Replace `frontend/src/index.css` with Tailwind v4 import**

```css
@import "tailwindcss";
```

> En Tailwind v4 se usa `@import "tailwindcss"`. La sintaxis v3 (`@tailwind base/components/utilities`) no funciona en v4 y hace que las clases arbitrarias como `bg-[#4a2c17]` no se apliquen.

- [ ] **Step 4: Configure Vite proxy — replace `frontend/vite.config.js`**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000'
    }
  }
})
```

- [ ] **Step 5: Commit**

```bash
cd /Users/fede/repos/cafeteria
git add frontend/
git commit -m "feat: frontend scaffold with Vite, React, Tailwind"
```

---

## Task 7: API client

**Files:**
- Create: `frontend/src/api.js`

- [ ] **Step 1: Create `frontend/src/api.js`**

```js
const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  if (res.status === 204) return null
  return res.json()
}

export const api = {
  getProducts: () => request('/products/'),
  getProduct: (id) => request(`/products/${id}`),
  createProduct: (data) => request('/products/', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id, data) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

  getCategories: () => request('/categories/'),
  getCategory: (id) => request(`/categories/${id}`),
  createCategory: (data) => request('/categories/', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id, data) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/api.js
git commit -m "feat: API client wrapper"
```

---

## Task 8: Sidebar component

**Files:**
- Create: `frontend/src/components/Sidebar.jsx`

- [ ] **Step 1: Create `frontend/src/components/Sidebar.jsx`**

```jsx
export default function Sidebar({ view, onViewChange }) {
  const navItem = (name, label, icon) => (
    <button
      onClick={() => onViewChange(name)}
      className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        view === name
          ? 'bg-[#6b3d20] text-[#f5e6d3]'
          : 'text-[#c4a882] hover:text-[#f5e6d3] hover:bg-[#5a3018]'
      }`}
    >
      {icon} {label}
    </button>
  )

  return (
    <div className="w-52 flex-shrink-0 bg-[#4a2c17] h-screen flex flex-col p-4">
      <div className="text-[#d4a96a] font-bold text-lg mb-6">☕ Bean There</div>
      <nav className="flex flex-col gap-1">
        {navItem('products', 'Productos', '📦')}
        {navItem('categories', 'Categorías', '🏷')}
      </nav>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/components/Sidebar.jsx
git commit -m "feat: sidebar navigation component"
```

---

## Task 9: Product card and list

**Files:**
- Create: `frontend/src/components/ProductCard.jsx`
- Create: `frontend/src/components/ProductList.jsx`

- [ ] **Step 1: Create `frontend/src/components/ProductCard.jsx`**

```jsx
export default function ProductCard({ product, onEdit, onDelete }) {
  const badgeStyle = product.category
    ? { backgroundColor: product.category.color + '33', color: product.category.color }
    : { backgroundColor: '#f0e0c8', color: '#a07040' }

  return (
    <div className={`bg-[#fff8f0] border border-[#e8d5b7] rounded-xl p-4 flex flex-col gap-2 ${!product.available ? 'opacity-60' : ''}`}>
      <div className="flex justify-between items-start">
        <h3 className="font-semibold text-[#3d1f0a] text-sm leading-tight">{product.name}</h3>
        <div className="flex gap-1">
          <button onClick={() => onEdit(product)} className="text-[#8b5e3c] hover:text-[#4a2c17] text-xs px-1">✏️</button>
          <button onClick={() => onDelete(product.id)} className="text-[#8b5e3c] hover:text-red-600 text-xs px-1">🗑</button>
        </div>
      </div>
      <div className="text-[#d4a96a] font-bold text-lg">${product.price.toFixed(2)}</div>
      {product.category && (
        <span className="text-xs px-2 py-0.5 rounded-full self-start font-medium" style={badgeStyle}>
          {product.category.name}
        </span>
      )}
      {product.description && (
        <p className="text-[#8b5e3c] text-xs">{product.description}</p>
      )}
      <div className={`text-xs font-medium ${product.available ? 'text-green-600' : 'text-red-500'}`}>
        {product.available ? '● Disponible' : '● No disponible'}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `frontend/src/components/ProductList.jsx`**

```jsx
import { useState } from 'react'
import ProductCard from './ProductCard'

export default function ProductList({ products, categories, onEdit, onDelete, onAdd }) {
  const [filterCat, setFilterCat] = useState(null)

  const filtered = filterCat
    ? products.filter(p => p.category?.id === filterCat)
    : products

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-[#3d1f0a] font-bold text-xl">Productos</h2>
        <button
          onClick={onAdd}
          className="bg-[#4a2c17] text-[#f5e6d3] text-sm px-4 py-2 rounded-lg hover:bg-[#6b3d20] transition-colors"
        >
          + Agregar
        </button>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        <button
          onClick={() => setFilterCat(null)}
          className={`text-xs px-3 py-1 rounded-full border transition-colors ${
            filterCat === null
              ? 'bg-[#4a2c17] text-[#f5e6d3] border-[#4a2c17]'
              : 'text-[#8b5e3c] border-[#d4a96a] hover:bg-[#f0e0c8]'
          }`}
        >
          Todos
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setFilterCat(cat.id)}
            className={`text-xs px-3 py-1 rounded-full border transition-colors ${
              filterCat === cat.id
                ? 'text-white border-transparent'
                : 'border-[#d4a96a] hover:bg-[#f0e0c8]'
            }`}
            style={filterCat === cat.id ? { backgroundColor: cat.color } : { color: cat.color }}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(product => (
          <ProductCard
            key={product.id}
            product={product}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/ProductCard.jsx frontend/src/components/ProductList.jsx
git commit -m "feat: product card and list with category filter"
```

---

## Task 10: Product slide-in panel

**Files:**
- Create: `frontend/src/components/ProductPanel.jsx`

- [ ] **Step 1: Create `frontend/src/components/ProductPanel.jsx`**

```jsx
import { useState, useEffect } from 'react'

const EMPTY = { name: '', price: '', description: '', available: true, category_id: '' }

export default function ProductPanel({ product, categories, onSave, onClose }) {
  const [form, setForm] = useState(EMPTY)

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name,
        price: product.price,
        description: product.description,
        available: product.available,
        category_id: product.category_id ?? '',
      })
    } else {
      setForm(EMPTY)
    }
  }, [product])

  function handleSubmit(e) {
    e.preventDefault()
    onSave({
      ...form,
      price: parseFloat(form.price),
      category_id: form.category_id ? parseInt(form.category_id) : null,
    })
  }

  const field = (label, key, type = 'text') => (
    <div className="mb-3">
      <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        className="w-full bg-[#fdf6ee] border border-[#d4a96a] rounded-md px-3 py-2 text-sm text-[#3d1f0a] focus:outline-none focus:ring-1 focus:ring-[#d4a96a]"
        step={type === 'number' ? '0.01' : undefined}
      />
    </div>
  )

  return (
    <div className="w-80 flex-shrink-0 bg-white border-l border-[#e8d5b7] h-screen overflow-y-auto p-5 flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-[#3d1f0a]">{product ? '✏️ Editar' : '➕ Nuevo'} Producto</h3>
        <button onClick={onClose} className="text-[#8b5e3c] hover:text-[#3d1f0a] text-lg leading-none">×</button>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col flex-1">
        {field('Nombre', 'name')}
        {field('Precio', 'price', 'number')}
        <div className="mb-3">
          <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">Categoría</label>
          <select
            value={form.category_id}
            onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}
            className="w-full bg-[#fdf6ee] border border-[#d4a96a] rounded-md px-3 py-2 text-sm text-[#3d1f0a] focus:outline-none focus:ring-1 focus:ring-[#d4a96a]"
          >
            <option value="">Sin categoría</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="mb-3">
          <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">Descripción</label>
          <textarea
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            rows={3}
            className="w-full bg-[#fdf6ee] border border-[#d4a96a] rounded-md px-3 py-2 text-sm text-[#3d1f0a] focus:outline-none focus:ring-1 focus:ring-[#d4a96a] resize-none"
          />
        </div>
        <div className="mb-4 flex items-center gap-2">
          <input
            type="checkbox"
            id="available"
            checked={form.available}
            onChange={e => setForm(f => ({ ...f, available: e.target.checked }))}
            className="accent-[#4a2c17]"
          />
          <label htmlFor="available" className="text-sm text-[#3d1f0a]">Disponible</label>
        </div>
        <div className="flex gap-2 mt-auto">
          <button type="button" onClick={onClose} className="flex-1 border border-[#d4a96a] text-[#8b5e3c] rounded-md py-2 text-sm hover:bg-[#f0e0c8]">
            Cancelar
          </button>
          <button type="submit" className="flex-1 bg-[#4a2c17] text-[#f5e6d3] rounded-md py-2 text-sm hover:bg-[#6b3d20]">
            Guardar
          </button>
        </div>
      </form>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/components/ProductPanel.jsx
git commit -m "feat: product slide-in panel for create/edit"
```

---

## Task 11: Category list and panel

**Files:**
- Create: `frontend/src/components/CategoryList.jsx`
- Create: `frontend/src/components/CategoryPanel.jsx`

- [ ] **Step 1: Create `frontend/src/components/CategoryList.jsx`**

```jsx
export default function CategoryList({ categories, onEdit, onDelete, onAdd }) {
  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-[#3d1f0a] font-bold text-xl">Categorías</h2>
        <button
          onClick={onAdd}
          className="bg-[#4a2c17] text-[#f5e6d3] text-sm px-4 py-2 rounded-lg hover:bg-[#6b3d20] transition-colors"
        >
          + Agregar
        </button>
      </div>
      <div className="flex flex-col gap-3">
        {categories.map(cat => (
          <div key={cat.id} className="bg-[#fff8f0] border border-[#e8d5b7] rounded-xl p-4 flex items-center gap-4">
            <div className="w-8 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
            <div className="flex-1">
              <div className="font-semibold text-[#3d1f0a] text-sm">{cat.name}</div>
              <div className="text-[#8b5e3c] text-xs">{cat.description}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => onEdit(cat)} className="text-[#8b5e3c] hover:text-[#4a2c17] text-xs">✏️</button>
              <button onClick={() => onDelete(cat.id)} className="text-[#8b5e3c] hover:text-red-600 text-xs">🗑</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `frontend/src/components/CategoryPanel.jsx`**

```jsx
import { useState, useEffect } from 'react'

const EMPTY = { name: '', description: '', color: '#8B5E3C' }

export default function CategoryPanel({ category, onSave, onClose }) {
  const [form, setForm] = useState(EMPTY)

  useEffect(() => {
    setForm(category ? { name: category.name, description: category.description, color: category.color } : EMPTY)
  }, [category])

  function handleSubmit(e) {
    e.preventDefault()
    onSave(form)
  }

  const field = (label, key) => (
    <div className="mb-3">
      <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">{label}</label>
      <input
        type="text"
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        className="w-full bg-[#fdf6ee] border border-[#d4a96a] rounded-md px-3 py-2 text-sm text-[#3d1f0a] focus:outline-none focus:ring-1 focus:ring-[#d4a96a]"
      />
    </div>
  )

  return (
    <div className="w-80 flex-shrink-0 bg-white border-l border-[#e8d5b7] h-screen overflow-y-auto p-5 flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-[#3d1f0a]">{category ? '✏️ Editar' : '➕ Nueva'} Categoría</h3>
        <button onClick={onClose} className="text-[#8b5e3c] hover:text-[#3d1f0a] text-lg leading-none">×</button>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col flex-1">
        {field('Nombre', 'name')}
        {field('Descripción', 'description')}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">Color</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.color}
              onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
              className="w-10 h-10 rounded cursor-pointer border border-[#d4a96a]"
            />
            <span className="text-sm text-[#8b5e3c]">{form.color}</span>
          </div>
        </div>
        <div className="flex gap-2 mt-auto">
          <button type="button" onClick={onClose} className="flex-1 border border-[#d4a96a] text-[#8b5e3c] rounded-md py-2 text-sm hover:bg-[#f0e0c8]">
            Cancelar
          </button>
          <button type="submit" className="flex-1 bg-[#4a2c17] text-[#f5e6d3] rounded-md py-2 text-sm hover:bg-[#6b3d20]">
            Guardar
          </button>
        </div>
      </form>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/CategoryList.jsx frontend/src/components/CategoryPanel.jsx
git commit -m "feat: category list and slide-in panel"
```

---

## Task 12: App shell and wiring

**Files:**
- Modify: `frontend/src/App.jsx`
- Modify: `frontend/src/main.jsx`

- [ ] **Step 1: Replace `frontend/src/App.jsx`**

```jsx
import { useState, useEffect, useCallback } from 'react'
import { api } from './api'
import Sidebar from './components/Sidebar'
import ProductList from './components/ProductList'
import ProductPanel from './components/ProductPanel'
import CategoryList from './components/CategoryList'
import CategoryPanel from './components/CategoryPanel'

export default function App() {
  const [view, setView] = useState('products')
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [panel, setPanel] = useState(null) // null | { type: 'product'|'category', data: obj|null }

  const refresh = useCallback(async () => {
    const [prods, cats] = await Promise.all([api.getProducts(), api.getCategories()])
    setProducts(prods)
    setCategories(cats)
  }, [])

  useEffect(() => { refresh() }, [refresh])

  async function saveProduct(data) {
    if (panel?.data) {
      await api.updateProduct(panel.data.id, data)
    } else {
      await api.createProduct(data)
    }
    setPanel(null)
    refresh()
  }

  async function deleteProduct(id) {
    await api.deleteProduct(id)
    refresh()
  }

  async function saveCategory(data) {
    if (panel?.data) {
      await api.updateCategory(panel.data.id, data)
    } else {
      await api.createCategory(data)
    }
    setPanel(null)
    refresh()
  }

  async function deleteCategory(id) {
    await api.deleteCategory(id)
    refresh()
  }

  return (
    <div className="flex h-screen bg-[#fdf6ee] font-sans overflow-hidden">
      <Sidebar view={view} onViewChange={v => { setView(v); setPanel(null) }} />
      <div className="flex flex-1 overflow-hidden">
        {view === 'products' ? (
          <ProductList
            products={products}
            categories={categories}
            onEdit={p => setPanel({ type: 'product', data: p })}
            onDelete={deleteProduct}
            onAdd={() => setPanel({ type: 'product', data: null })}
          />
        ) : (
          <CategoryList
            categories={categories}
            onEdit={c => setPanel({ type: 'category', data: c })}
            onDelete={deleteCategory}
            onAdd={() => setPanel({ type: 'category', data: null })}
          />
        )}
        {panel?.type === 'product' && (
          <ProductPanel
            product={panel.data}
            categories={categories}
            onSave={saveProduct}
            onClose={() => setPanel(null)}
          />
        )}
        {panel?.type === 'category' && (
          <CategoryPanel
            category={panel.data}
            onSave={saveCategory}
            onClose={() => setPanel(null)}
          />
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Replace `frontend/src/main.jsx`**

```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- [ ] **Step 3: Start frontend and verify**

```bash
cd /Users/fede/repos/cafeteria/frontend
npm run dev
```

Open http://localhost:5173 — should show the cafeteria app with 8 products, sidebar nav, category filter chips, and functional add/edit/delete via the side panel.

- [ ] **Step 4: Commit**

```bash
cd /Users/fede/repos/cafeteria
git add frontend/src/App.jsx frontend/src/main.jsx
git commit -m "feat: app shell, view wiring, CRUD integration"
```
