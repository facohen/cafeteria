from sqlalchemy.orm import Session
from .models import Categoria, Producto


def run_seed(db: Session) -> None:
    if db.query(Categoria).count() > 0:
        return

    categorias = {
        "Espresso": Categoria(nombre="Espresso", descripcion="Cafés de espresso clásicos", color="#4A2C2A"),
        "Frappés": Categoria(nombre="Frappés", descripcion="Bebidas frías con base de café", color="#A0522D"),
        "Pasteles": Categoria(nombre="Pasteles", descripcion="Tortas, medialunas y repostería", color="#D4A017"),
        "Snacks": Categoria(nombre="Snacks", descripcion="Opciones saladas y rápidas", color="#6B8E23"),
        "Especiales": Categoria(nombre="Especiales", descripcion="Creaciones exclusivas de la casa", color="#8B008B"),
    }

    for cat in categorias.values():
        db.add(cat)
    db.flush()

    productos = [
        Producto(nombre="Café Americano", precio=350.0, descripcion="Espresso largo con agua caliente", disponible=True, categoria=categorias["Espresso"]),
        Producto(nombre="Cappuccino", precio=420.0, descripcion="Espresso con leche vaporizada y espuma", disponible=True, categoria=categorias["Espresso"]),
        Producto(nombre="Frappé de Caramelo", precio=580.0, descripcion="Frappé con salsa de caramelo y crema", disponible=True, categoria=categorias["Frappés"]),
        Producto(nombre="Frappé Moka", precio=580.0, descripcion="Frappé con chocolate y café", disponible=True, categoria=categorias["Frappés"]),
        Producto(nombre="Medialunas", precio=280.0, descripcion="Tres medialunas de manteca artesanales", disponible=True, categoria=categorias["Pasteles"]),
        Producto(nombre="Tarta de Ricota", precio=450.0, descripcion="Porción de tarta casera de ricota", disponible=True, categoria=categorias["Pasteles"]),
        Producto(nombre="Sandwich Club", precio=620.0, descripcion="Triple de miga con jamón, queso y tomate", disponible=False, categoria=categorias["Snacks"]),
        Producto(nombre="Especial de la Casa", precio=750.0, descripcion="Bebida sorpresa según temporada", disponible=True, categoria=categorias["Especiales"]),
    ]

    for prod in productos:
        db.add(prod)
    db.commit()
