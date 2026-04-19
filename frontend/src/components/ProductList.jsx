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
