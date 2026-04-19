import { useState, useEffect } from 'react'
import { api } from '../api'

const VACIO = { nombre: '', descripcion: '', color: '#4A2C2A' }

export default function CategoryPanel({ categoria, onCerrar, onGuardado }) {
  const [form, setForm] = useState(VACIO)
  const [error, setError] = useState(null)
  const [confirmando, setConfirmando] = useState(false)
  const esNuevo = !categoria

  useEffect(() => {
    if (categoria) {
      setForm({ nombre: categoria.nombre, descripcion: categoria.descripcion, color: categoria.color })
    } else {
      setForm(VACIO)
    }
    setError(null)
    setConfirmando(false)
  }, [categoria])

  async function handleGuardar(e) {
    e.preventDefault()
    setError(null)
    try {
      if (esNuevo) {
        await api.createCategoria(form)
      } else {
        await api.updateCategoria(categoria.id, form)
      }
      onGuardado()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleEliminar() {
    setError(null)
    try {
      await api.deleteCategoria(categoria.id)
      onGuardado()
    } catch (err) {
      setError(err.message)
      setConfirmando(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-10" onClick={onCerrar} />

      <aside className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl z-20 flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b">
          <h2 className="text-lg font-semibold text-cafe-dark">
            {esNuevo ? 'Nueva categoría' : 'Editar categoría'}
          </h2>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleGuardar} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
            <input
              required
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cafe-medium"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
            <textarea
              rows={3}
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cafe-medium"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="w-10 h-10 rounded cursor-pointer border"
              />
              <span className="text-sm text-gray-500 font-mono">{form.color}</span>
            </div>
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 bg-cafe-medium text-white py-2 rounded-lg text-sm font-medium hover:bg-cafe-dark transition-colors"
            >
              Guardar
            </button>
            {!esNuevo && (
              <button
                type="button"
                onClick={() => setConfirmando(true)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-red-600 border border-red-300 hover:bg-red-50 transition-colors"
              >
                Eliminar
              </button>
            )}
          </div>
        </form>
      </aside>

      {confirmando && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-80">
            <h3 className="text-base font-semibold text-cafe-dark mb-2">¿Eliminar categoría?</h3>
            <p className="text-sm text-gray-600 mb-4">Esta acción no se puede deshacer.</p>
            {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
            <div className="flex gap-3">
              <button
                onClick={handleEliminar}
                className="flex-1 bg-red-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-red-700"
              >
                Sí, eliminar
              </button>
              <button
                onClick={() => { setConfirmando(false); setError(null) }}
                className="flex-1 border py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
