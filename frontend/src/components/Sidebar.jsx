export default function Sidebar({ view, onViewChange }) {
  const navItem = (name, label, icon) => (
    <button
      onClick={() => onViewChange(name)}
      className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        view === name
          ? 'bg-[#6b3d20] text-[#f5e6d3]'
          : 'text-[#c4a882] hover:text-[#f5e6d3] hover:bg-[#5a3018]'
      }`}
    >
      {icon} {label}
    </button>
  )

  return (
    <div className="w-52 flex-shrink-0 bg-[#4a2c17] h-screen flex flex-col p-4">
      <div className="text-[#d4a96a] font-bold text-lg mb-6">☕ Bean There</div>
      <nav className="flex flex-col gap-1">
        {navItem('products', 'Productos', '📦')}
        {navItem('categories', 'Categorías', '🏷')}
      </nav>
    </div>
  )
}
