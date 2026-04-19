# CafeCito — Prompt de Construcción

Construí una app web de gestión de cafetería llamada **CafeCito**. Es un MVP interno para que el equipo de una cafetería artesanal gestione su catálogo de productos y categorías desde el navegador.

---

## Producto

CafeCito reemplaza las planillas y el papel. Permite ver el menú completo, actualizar precios, marcar productos como no disponibles y organizar todo por categorías. Tiene que verse bien desde el primer arranque, sin configuración manual.

---

## Funcionalidades

**Productos**
- Grilla de cards con todos los productos
- Filtrar por categoría
- Crear, editar y eliminar productos
- Cada producto tiene: nombre, precio, descripción, categoría y estado de disponibilidad
- Los productos no disponibles se ven visualmente diferenciados

**Categorías**
- Lista de categorías con color identificador
- Crear, editar y eliminar categorías
- Cada categoría tiene: nombre, descripción y color

**General**
- La app arranca con datos precargados — nunca debe verse vacía
- Interfaz completamente en español
- El nombre **CafeCito** visible en todo momento en la navegación

---

## Datos iniciales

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

## Diseño

- Estética de cafetería moderna: marrones, beige y dorado
- Sidebar fijo con navegación y nombre de la app
- Cards de productos con badge de categoría y dot de disponibilidad (verde/rojo)
- Formularios en panel lateral deslizante — no interrumpe la vista del catálogo
- Sin modales centrados

---

## Restricciones

- Base de datos: **solo SQLite** — sin Postgres, sin MySQL, sin nada externo
- UI: **todo en español** — ningún texto visible en inglés
- Sin login ni autenticación
- Sin paginación — los 8 productos caben en pantalla
- Sin gestión de pedidos ni órdenes — solo catálogo
- El stack y la arquitectura se definen en brainstorming antes de construir

---

## Fuera de alcance

- Autenticación
- Pedidos u órdenes
- Imágenes de productos
- Reportes
