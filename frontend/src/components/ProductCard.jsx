export default function ProductCard({ product, onEdit, onDelete }) {
  const badgeStyle = product.category
    ? { backgroundColor: product.category.color + '33', color: product.category.color }
    : { backgroundColor: '#f0e0c8', color: '#a07040' }

  return (
    <div className={`bg-[#fff8f0] border border-[#e8d5b7] rounded-xl p-4 flex flex-col gap-2 ${!product.available ? 'opacity-60' : ''}`}>
      <div className="flex justify-between items-start">
        <h3 className="font-semibold text-[#3d1f0a] text-sm leading-tight">{product.name}</h3>
        <div className="flex gap-1">
          <button onClick={() => onEdit(product)} className="text-[#8b5e3c] hover:text-[#4a2c17] text-xs px-1">✏️</button>
          <button onClick={() => onDelete(product.id)} className="text-[#8b5e3c] hover:text-red-600 text-xs px-1">🗑</button>
        </div>
      </div>
      <div className="text-[#d4a96a] font-bold text-lg">${product.price.toFixed(2)}</div>
      {product.category && (
        <span className="text-xs px-2 py-0.5 rounded-full self-start font-medium" style={badgeStyle}>
          {product.category.name}
        </span>
      )}
      {product.description && (
        <p className="text-[#8b5e3c] text-xs">{product.description}</p>
      )}
      <div className={`text-xs font-medium ${product.available ? 'text-green-600' : 'text-red-500'}`}>
        {product.available ? '● Disponible' : '● No disponible'}
      </div>
    </div>
  )
}
