import { useState, useEffect } from 'react'
import { api } from '../api'
import ProductCard from './ProductCard'

export default function ProductList({ onSeleccionar, onNuevo, refreshKey }) {
  const [productos, setProductos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [filtroCategoria, setFiltroCategoria] = useState(null)

  useEffect(() => {
    api.getCategorias().then(setCategorias)
  }, [])

  useEffect(() => {
    api.getProductos(filtroCategoria).then(setProductos)
  }, [filtroCategoria, refreshKey])

  return (
    <div className="flex flex-col h-full">
      <div className="flex gap-2 flex-wrap mb-6">
        <button
          onClick={() => setFiltroCategoria(null)}
          className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
            filtroCategoria === null
              ? 'bg-cafe-medium text-white border-cafe-medium'
              : 'bg-white text-cafe-medium border-cafe-medium hover:bg-cafe-cream'
          }`}
        >
          Todos
        </button>
        {categorias.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setFiltroCategoria(cat.id)}
            className="px-3 py-1 rounded-full text-sm font-medium text-white transition-opacity hover:opacity-80"
            style={{
              backgroundColor: filtroCategoria === cat.id ? cat.color : cat.color + 'AA',
              border: `2px solid ${cat.color}`,
            }}
          >
            {cat.nombre}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 flex-1 overflow-y-auto">
        {productos.map((prod) => (
          <ProductCard key={prod.id} producto={prod} onClick={() => onSeleccionar(prod)} />
        ))}
      </div>

      <button
        onClick={onNuevo}
        className="fixed bottom-8 right-8 w-14 h-14 rounded-full bg-cafe-gold text-white text-2xl shadow-lg hover:bg-cafe-medium transition-colors flex items-center justify-center"
        title="Nuevo producto"
      >
        +
      </button>
    </div>
  )
}
