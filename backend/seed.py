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
            cat_name = p.get("category")
            product_data = {k: v for k, v in p.items() if k != "category"}
            product = Product(**product_data, category_id=cats.get(cat_name))
            db.add(product)
        db.commit()
    finally:
        db.close()
