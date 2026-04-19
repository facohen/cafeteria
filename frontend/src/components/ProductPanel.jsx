import { useState, useEffect } from 'react'

const EMPTY = { name: '', price: '', description: '', available: true, category_id: '' }

export default function ProductPanel({ product, categories, onSave, onClose }) {
  const [form, setForm] = useState(EMPTY)

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name,
        price: product.price,
        description: product.description,
        available: product.available,
        category_id: product.category_id ?? '',
      })
    } else {
      setForm(EMPTY)
    }
  }, [product])

  function handleSubmit(e) {
    e.preventDefault()
    onSave({
      ...form,
      price: parseFloat(form.price),
      category_id: form.category_id ? parseInt(form.category_id) : null,
    })
  }

  const field = (label, key, type = 'text') => (
    <div className="mb-3">
      <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        className="w-full bg-[#fdf6ee] border border-[#d4a96a] rounded-md px-3 py-2 text-sm text-[#3d1f0a] focus:outline-none focus:ring-1 focus:ring-[#d4a96a]"
        step={type === 'number' ? '0.01' : undefined}
      />
    </div>
  )

  return (
    <div className="w-80 flex-shrink-0 bg-white border-l border-[#e8d5b7] h-screen overflow-y-auto p-5 flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-[#3d1f0a]">{product ? '✏️ Editar' : '➕ Nuevo'} Producto</h3>
        <button onClick={onClose} className="text-[#8b5e3c] hover:text-[#3d1f0a] text-lg leading-none">×</button>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col flex-1">
        {field('Nombre', 'name')}
        {field('Precio', 'price', 'number')}
        <div className="mb-3">
          <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">Categoría</label>
          <select
            value={form.category_id}
            onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}
            className="w-full bg-[#fdf6ee] border border-[#d4a96a] rounded-md px-3 py-2 text-sm text-[#3d1f0a] focus:outline-none focus:ring-1 focus:ring-[#d4a96a]"
          >
            <option value="">Sin categoría</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="mb-3">
          <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">Descripción</label>
          <textarea
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            rows={3}
            className="w-full bg-[#fdf6ee] border border-[#d4a96a] rounded-md px-3 py-2 text-sm text-[#3d1f0a] focus:outline-none focus:ring-1 focus:ring-[#d4a96a] resize-none"
          />
        </div>
        <div className="mb-4 flex items-center gap-2">
          <input
            type="checkbox"
            id="available"
            checked={form.available}
            onChange={e => setForm(f => ({ ...f, available: e.target.checked }))}
            className="accent-[#4a2c17]"
          />
          <label htmlFor="available" className="text-sm text-[#3d1f0a]">Disponible</label>
        </div>
        <div className="flex gap-2 mt-auto">
          <button type="button" onClick={onClose} className="flex-1 border border-[#d4a96a] text-[#8b5e3c] rounded-md py-2 text-sm hover:bg-[#f0e0c8]">
            Cancelar
          </button>
          <button type="submit" className="flex-1 bg-[#4a2c17] text-[#f5e6d3] rounded-md py-2 text-sm hover:bg-[#6b3d20]">
            Guardar
          </button>
        </div>
      </form>
    </div>
  )
}
