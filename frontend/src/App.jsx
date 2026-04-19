import { useState, useEffect, useCallback } from 'react'
import { api } from './api'
import Sidebar from './components/Sidebar'
import ProductList from './components/ProductList'
import ProductPanel from './components/ProductPanel'
import CategoryList from './components/CategoryList'
import CategoryPanel from './components/CategoryPanel'

export default function App() {
  const [view, setView] = useState('products')
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [panel, setPanel] = useState(null)

  const refresh = useCallback(async () => {
    const [prods, cats] = await Promise.all([api.getProducts(), api.getCategories()])
    setProducts(prods)
    setCategories(cats)
  }, [])

  useEffect(() => { refresh() }, [refresh])

  async function saveProduct(data) {
    if (panel?.data) {
      await api.updateProduct(panel.data.id, data)
    } else {
      await api.createProduct(data)
    }
    setPanel(null)
    refresh()
  }

  async function deleteProduct(id) {
    await api.deleteProduct(id)
    refresh()
  }

  async function saveCategory(data) {
    if (panel?.data) {
      await api.updateCategory(panel.data.id, data)
    } else {
      await api.createCategory(data)
    }
    setPanel(null)
    refresh()
  }

  async function deleteCategory(id) {
    await api.deleteCategory(id)
    refresh()
  }

  return (
    <div className="flex h-screen bg-[#fdf6ee] font-sans overflow-hidden">
      <Sidebar view={view} onViewChange={v => { setView(v); setPanel(null) }} />
      <div className="flex flex-1 overflow-hidden">
        {view === 'products' ? (
          <ProductList
            products={products}
            categories={categories}
            onEdit={p => setPanel({ type: 'product', data: p })}
            onDelete={deleteProduct}
            onAdd={() => setPanel({ type: 'product', data: null })}
          />
        ) : (
          <CategoryList
            categories={categories}
            onEdit={c => setPanel({ type: 'category', data: c })}
            onDelete={deleteCategory}
            onAdd={() => setPanel({ type: 'category', data: null })}
          />
        )}
        {panel?.type === 'product' && (
          <ProductPanel
            product={panel.data}
            categories={categories}
            onSave={saveProduct}
            onClose={() => setPanel(null)}
          />
        )}
        {panel?.type === 'category' && (
          <CategoryPanel
            category={panel.data}
            onSave={saveCategory}
            onClose={() => setPanel(null)}
          />
        )}
      </div>
    </div>
  )
}
