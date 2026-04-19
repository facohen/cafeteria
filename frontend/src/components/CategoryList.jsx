export default function CategoryList({ categories, onEdit, onDelete, onAdd }) {
  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-[#3d1f0a] font-bold text-xl">Categorías</h2>
        <button
          onClick={onAdd}
          className="bg-[#4a2c17] text-[#f5e6d3] text-sm px-4 py-2 rounded-lg hover:bg-[#6b3d20] transition-colors"
        >
          + Agregar
        </button>
      </div>
      <div className="flex flex-col gap-3">
        {categories.map(cat => (
          <div key={cat.id} className="bg-[#fff8f0] border border-[#e8d5b7] rounded-xl p-4 flex items-center gap-4">
            <div className="w-8 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }} />
            <div className="flex-1">
              <div className="font-semibold text-[#3d1f0a] text-sm">{cat.name}</div>
              <div className="text-[#8b5e3c] text-xs">{cat.description}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => onEdit(cat)} className="text-[#8b5e3c] hover:text-[#4a2c17] text-xs">✏️</button>
              <button onClick={() => onDelete(cat.id)} className="text-[#8b5e3c] hover:text-red-600 text-xs">🗑</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
