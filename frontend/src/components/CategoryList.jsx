import { useEffect, useState } from 'react'
import { api } from '../api'

export default function CategoryList({ onSeleccionar, onNuevo, refreshKey }) {
  const [categorias, setCategorias] = useState([])

  useEffect(() => {
    api.getCategorias().then(setCategorias)
  }, [refreshKey])

  return (
    <div className="relative">
      <div className="space-y-3">
        {categorias.map((cat) => (
          <div
            key={cat.id}
            onClick={() => onSeleccionar(cat)}
            className="bg-white rounded-xl p-4 shadow-sm border cursor-pointer hover:shadow-md transition-shadow flex items-center gap-4"
          >
            <span
              className="w-5 h-5 rounded-full flex-shrink-0"
              style={{ backgroundColor: cat.color }}
            />
            <div>
              <p className="font-semibold text-cafe-dark text-sm">{cat.nombre}</p>
              {cat.descripcion && (
                <p className="text-xs text-gray-500 mt-0.5">{cat.descripcion}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={onNuevo}
        className="fixed bottom-8 right-8 w-14 h-14 rounded-full bg-cafe-gold text-white text-2xl shadow-lg hover:bg-cafe-medium transition-colors flex items-center justify-center"
        title="Nueva categoría"
      >
        +
      </button>
    </div>
  )
}
