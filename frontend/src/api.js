const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Error desconocido' }))
    throw new Error(err.detail || 'Error desconocido')
  }
  if (res.status === 204) return null
  return res.json()
}

export const api = {
  getCategorias: () => request('/categories/'),
  createCategoria: (data) => request('/categories/', { method: 'POST', body: JSON.stringify(data) }),
  updateCategoria: (id, data) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategoria: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  getProductos: (categoriaId) => {
    const qs = categoriaId != null ? `?categoria_id=${categoriaId}` : ''
    return request(`/products/${qs}`)
  },
  createProducto: (data) => request('/products/', { method: 'POST', body: JSON.stringify(data) }),
  updateProducto: (id, data) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProducto: (id) => request(`/products/${id}`, { method: 'DELETE' }),
}
