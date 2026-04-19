export default function ProductCard({ producto, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl p-4 shadow-sm border cursor-pointer hover:shadow-md transition-shadow ${
        !producto.disponible ? 'opacity-50' : ''
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-semibold text-cafe-dark text-sm leading-tight">{producto.nombre}</h3>
        <span
          className={`w-2.5 h-2.5 rounded-full mt-1 ml-2 flex-shrink-0 ${
            producto.disponible ? 'bg-green-500' : 'bg-red-500'
          }`}
        />
      </div>
      <p className="text-cafe-gold font-bold text-base mb-3">
        ${producto.precio.toLocaleString('es-AR')}
      </p>
      {producto.categoria && (
        <span
          className="inline-block text-white text-xs px-2 py-0.5 rounded-full font-medium"
          style={{ backgroundColor: producto.categoria.color }}
        >
          {producto.categoria.nombre}
        </span>
      )}
    </div>
  )
}
