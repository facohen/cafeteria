import { useState } from 'react'
import Sidebar from './components/Sidebar'
import ProductList from './components/ProductList'
import ProductPanel from './components/ProductPanel'
import CategoryList from './components/CategoryList'
import CategoryPanel from './components/CategoryPanel'

export default function App() {
  const [vista, setVista] = useState('productos')
  const [panelProducto, setPanelProducto] = useState(null)
  const [panelCategoria, setPanelCategoria] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  function handleGuardado() {
    setRefreshKey((k) => k + 1)
    setPanelProducto(null)
    setPanelCategoria(null)
  }

  return (
    <div className="flex min-h-screen bg-cafe-cream">
      <Sidebar vistaActiva={vista} onCambiarVista={setVista} />

      <main className="flex-1 p-8 overflow-hidden">
        <h2 className="text-2xl font-bold text-cafe-dark mb-6">
          {vista === 'productos' ? 'Productos' : 'Categorías'}
        </h2>

        {vista === 'productos' && (
          <ProductList
            onSeleccionar={setPanelProducto}
            onNuevo={() => setPanelProducto({})}
            refreshKey={refreshKey}
          />
        )}
        {vista === 'categorias' && (
          <CategoryList
            onSeleccionar={setPanelCategoria}
            onNuevo={() => setPanelCategoria({})}
            refreshKey={refreshKey}
          />
        )}
      </main>

      {panelProducto !== null && (
        <ProductPanel
          producto={panelProducto.id ? panelProducto : null}
          onCerrar={() => setPanelProducto(null)}
          onGuardado={handleGuardado}
        />
      )}
      {panelCategoria !== null && (
        <CategoryPanel
          categoria={panelCategoria.id ? panelCategoria : null}
          onCerrar={() => setPanelCategoria(null)}
          onGuardado={handleGuardado}
        />
      )}
    </div>
  )
}
