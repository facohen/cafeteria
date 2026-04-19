# CafeCito ☕ — Product Requirements Document

> App de gestión de cafetería para demostración en vivo. Fullstack, datos reales, interfaz en español.

---

## Contexto

CafeCito es el sistema interno de una cafetería artesanal. El equipo necesita gestionar su catálogo de productos y categorías desde una interfaz simple, moderna y en español. La app tiene que verse bien desde el primer arranque, con datos reales precargados.

---

## Problema que resuelve

Sin esta app, el equipo gestiona el menú en papel o planillas. CafeCito centraliza el catálogo, permite actualizar precios y disponibilidad al instante, y organiza los productos por categoría.

---

## Usuarios

- **Encargado de cafetería:** crea y edita productos, cambia disponibilidad, gestiona categorías
- No hay roles ni autenticación — es una app interna de uso único

---

## Funcionalidades requeridas

### Productos
- Ver todos los productos en una grilla de cards
- Filtrar por categoría
- Crear nuevo producto
- Editar producto existente (nombre, precio, descripción, categoría, disponibilidad)
- Eliminar producto
- Ver claramente si un producto está disponible o no

### Categorías
- Ver lista de categorías con su color identificador
- Crear, editar y eliminar categorías
- Cada categoría tiene nombre, descripción y color

### General
- Datos precargados al iniciar (no debe verse vacía en la demo)
- Interfaz 100% en español
- Nombre de la app: **CafeCito** visible en todo momento

---

## Datos del negocio

### Categorías iniciales

| Nombre | Descripción | Color |
|--------|-------------|-------|
| Espresso | Cafés base espresso tradicionales | marrón |
| Frappés | Bebidas heladas y cremosas | azul |
| Pasteles | Repostería artesanal y dulces | lila |
| Snacks | Comida ligera y sandwiches | arena |
| Especiales | Bebidas únicas de temporada | verde |

### Productos iniciales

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

## Diseño y experiencia

- Estética de cafetería moderna: colores marrones, beige y dorado
- Sidebar de navegación fijo con el logo de la app
- Cards de productos elegantes con badge de categoría y estado de disponibilidad
- Formularios en un panel lateral deslizante (no interrumpe la vista del catálogo)
- Sin modales centrados, sin popups

---

## Safeguards para la implementación

- **Base de datos:** solo SQLite — no proponer ni usar Postgres, MySQL u otra
- **Idioma:** toda la UI en español — ningún texto visible en inglés
- **Sin autenticación:** no agregar login, roles ni guards
- **Sin paginación:** los 8 productos entran en pantalla
- **Sin órdenes ni pedidos:** el alcance es solo el catálogo
- **TailwindCSS v4:** la configuración de PostCSS y el import de CSS son distintos a v3 — confirmar versión antes de escribir config
- **Seed automático:** la app nunca debe verse vacía al iniciar por primera vez
- **Stack a decidir en brainstorming:** el instructor elige Python/Node, DB y librerías con el grupo en el momento

---

## Fuera de alcance

- Autenticación y roles
- Gestión de pedidos u órdenes
- Carga de imágenes
- Reportes o analytics
- Multi-idioma
