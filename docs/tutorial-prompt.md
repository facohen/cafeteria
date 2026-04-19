# CafeCito ☕

CafeCito es una app web para que el equipo de una cafetería artesanal gestione su catálogo de productos y categorías. El objetivo es reemplazar las planillas y el papel con una interfaz moderna, simple y en español que se vea bien desde el primer arranque.

## Qué hace

El sistema permite ver todos los productos del menú en una grilla de cards, filtrarlos por categoría, y crear, editar o eliminar productos y categorías. Cada producto tiene nombre, precio, descripción, categoría asignada y un estado de disponibilidad. Los productos no disponibles se muestran visualmente diferenciados del resto. Las categorías tienen nombre, descripción y un color identificador que se usa en los badges de cada producto.

## Cómo se usa

El encargado de la cafetería entra a la app, ve el catálogo completo y puede tocar cualquier producto para editarlo desde un panel lateral que se desliza sin interrumpir la vista. Para agregar algo nuevo usa el botón de la esquina. No hay login, no hay roles, es una herramienta interna de uso directo.

## Cómo se ve

La interfaz tiene un sidebar oscuro con el nombre CafeCito y la navegación entre Productos y Categorías. El área principal muestra las cards sobre un fondo crema cálido, con chips de filtro por categoría arriba. Cada card muestra el nombre, precio, un badge con el color de la categoría y un punto verde o rojo según disponibilidad. La paleta es de cafetería: marrones, beige y dorado.

## Datos iniciales

La app arranca con cinco categorías — Espresso, Frappés, Pasteles, Snacks y Especiales — y ocho productos precargados que representan un menú real de cafetería. El Sandwich Club arranca como no disponible. Todo esto debe estar cargado automáticamente sin intervención del usuario.

## Lo que no cambia

La interfaz es completamente en español, incluyendo todos los labels, botones y mensajes. La base de datos es embebida y no requiere instalación externa ni servidor separado. La app no tiene autenticación. El stack tecnológico se elige en brainstorming antes de construir.

## Cómo saber que está terminada

La app corre localmente, muestra los productos y categorías precargados al abrir por primera vez, y permite crear, editar y eliminar tanto productos como categorías sin errores. El diseño refleja la estética descrita y toda la interfaz está en español.
