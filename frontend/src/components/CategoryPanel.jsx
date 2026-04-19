import { useState, useEffect } from 'react'

const EMPTY = { name: '', description: '', color: '#8B5E3C' }

export default function CategoryPanel({ category, onSave, onClose }) {
  const [form, setForm] = useState(EMPTY)

  useEffect(() => {
    setForm(category ? { name: category.name, description: category.description, color: category.color } : EMPTY)
  }, [category])

  function handleSubmit(e) {
    e.preventDefault()
    onSave(form)
  }

  const field = (label, key) => (
    <div className="mb-3">
      <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">{label}</label>
      <input
        type="text"
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        className="w-full bg-[#fdf6ee] border border-[#d4a96a] rounded-md px-3 py-2 text-sm text-[#3d1f0a] focus:outline-none focus:ring-1 focus:ring-[#d4a96a]"
      />
    </div>
  )

  return (
    <div className="w-80 flex-shrink-0 bg-white border-l border-[#e8d5b7] h-screen overflow-y-auto p-5 flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-[#3d1f0a]">{category ? '✏️ Editar' : '➕ Nueva'} Categoría</h3>
        <button onClick={onClose} className="text-[#8b5e3c] hover:text-[#3d1f0a] text-lg leading-none">×</button>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col flex-1">
        {field('Nombre', 'name')}
        {field('Descripción', 'description')}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-[#8b5e3c] uppercase mb-1">Color</label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={form.color}
              onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
              className="w-10 h-10 rounded cursor-pointer border border-[#d4a96a]"
            />
            <span className="text-sm text-[#8b5e3c]">{form.color}</span>
          </div>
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
