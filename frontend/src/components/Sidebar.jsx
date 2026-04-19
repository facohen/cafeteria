export default function Sidebar({ vistaActiva, onCambiarVista }) {
  const items = [
    { id: 'productos', label: 'Productos' },
    { id: 'categorias', label: 'Categorías' },
  ]

  return (
    <aside className="w-56 min-h-screen bg-cafe-sidebar flex flex-col">
      <div className="px-6 py-6">
        <h1 className="text-2xl font-bold text-cafe-gold">CafeCito ☕</h1>
      </div>
      <nav className="flex-1 px-3">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onCambiarVista(item.id)}
            className={`w-full text-left px-4 py-3 rounded-lg mb-1 text-sm font-medium transition-colors ${
              vistaActiva === item.id
                ? 'bg-cafe-medium text-white'
                : 'text-cafe-light hover:bg-cafe-dark hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  )
}
