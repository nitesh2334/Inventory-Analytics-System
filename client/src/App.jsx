import { useState, useCallback } from 'react'
import ProductForm from './components/ProductForm'
import PurchaseForm from './components/PurchaseForm'
import SaleForm from './components/SaleForm'
import SupplierForm from './components/SupplierForm'
import InventoryTable from './components/InventoryTable'
import AnalyticsCards from './components/AnalyticsCards'
import StockBarChart from './components/StockBarChart'
import SupplierPieChart from './components/SupplierPieChart'
import SalesTrendChart from './components/SalesTrendChart'
import LowStockPanel from './components/LowStockPanel'
import ProfitComparisonChart from './components/ProfitComparisonChart'
import Toast from './components/Toast'
import useAnalytics from './hooks/useAnalytics'
import useTheme from './hooks/useTheme'

const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'M3.75 6h16.5M3.75 12h16.5m-16.5 6h16.5',
  },
  {
    id: 'products',
    label: 'Products',
    icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
  },
  {
    id: 'suppliers',
    label: 'Suppliers',
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z',
  },
]

const TAB_LABELS = {
  dashboard: 'Dashboard Overview',
  products: 'Products Management',
  suppliers: 'Supplier Directory',
  analytics: 'Analytics & Reports',
}

function App() {
  const [currentTab, setCurrentTab] = useState('dashboard')
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const { theme, toggleTheme } = useTheme()

  const { data: analyticsData, loading: analyticsLoading } = useAnalytics(refreshTrigger)

  const [toast, setToast] = useState(null)

  const handleProductCreated = useCallback(() => {
    setRefreshTrigger((n) => n + 1)
  }, [])

  const handleToast = useCallback((type, message) => {
    setToast({ type, message, id: Date.now() })
  }, [])

  const renderDashboard = () => (
    <>
      {/* Top row: metrics cards + low stock panel side-by-side on desktop */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        <div className="xl:col-span-3">
          <AnalyticsCards data={analyticsData} loading={analyticsLoading} />
        </div>
        <div className="xl:col-span-1">
          <LowStockPanel refreshTrigger={refreshTrigger} />
        </div>
      </div>

      {/* Sale form — POS flow */}
      <SaleForm onSaleRecorded={handleProductCreated} refreshTrigger={refreshTrigger} />

      {/* Sales trend chart */}
      <SalesTrendChart refreshTrigger={refreshTrigger} />
    </>
  )

  const renderProducts = () => (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProductForm onProductCreated={handleProductCreated} />
        <PurchaseForm onPurchaseCompleted={handleProductCreated} refreshTrigger={refreshTrigger} />
      </div>
      <InventoryTable
        refreshTrigger={refreshTrigger}
        onStockUpdated={handleProductCreated}
        onToast={handleToast}
      />
    </>
  )

  const renderSuppliers = () => (
    <SupplierForm onSupplierCreated={handleProductCreated} />
  )

  const renderAnalytics = () => (
    <>
      {/* Summary cards */}
      <AnalyticsCards data={analyticsData} loading={analyticsLoading} />

      {/* Revenue vs Profit comparison chart — full width for emphasis */}
      <ProfitComparisonChart refreshTrigger={refreshTrigger} />

      {/* Charts side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SalesTrendChart refreshTrigger={refreshTrigger} />
        <StockBarChart data={analyticsData} loading={analyticsLoading} />
      </div>

      {/* Pie chart — full width for emphasis */}
      <SupplierPieChart data={analyticsData} loading={analyticsLoading} />
    </>
  )

  const content = {
    dashboard: renderDashboard(),
    products: renderProducts(),
    suppliers: renderSuppliers(),
    analytics: renderAnalytics(),
  }

  return (
    <div className="min-h-screen bg-bg text-text flex">
      {/* ── Sidebar (fixed, sticky, no shifting) ── */}
      <aside className="w-64 shrink-0 h-screen sticky top-0 bg-surface border-r border-border flex flex-col overflow-hidden">
        {/* Brand */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-border shrink-0">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-text truncate">Inventory Analytics</h1>
            <p className="text-[10px] text-text-muted truncate">Management Dashboard</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                currentTab === item.id
                  ? 'bg-primary-light text-primary'
                  : 'text-text-muted hover:bg-secondary hover:text-text'
              }`}
            >
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
              </svg>
              {item.label}
            </button>
          ))}
        </nav>

        {/* Footer Area — dark mode toggle + status */}
        <div className="p-4 border-t border-border space-y-3 shrink-0">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition cursor-pointer text-text-muted hover:bg-secondary hover:text-text"
          >
            {theme === 'dark' ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
              </svg>
            )}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>

          <div className="flex items-center gap-2 text-[10px] text-text-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            All systems operational
          </div>
        </div>
      </aside>

      {/* ── Main Body ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-surface border-b border-border flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-2 text-sm text-text font-semibold">
            <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6h16.5M3.75 12h16.5m-16.5 6h16.5" />
            </svg>
            {TAB_LABELS[currentTab]}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-text-muted bg-secondary px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            Live
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6">
          {content[currentTab]}
        </main>

        {/* Footer */}
        <footer className="border-t border-border bg-surface">
          <div className="px-6 py-3 text-center text-[10px] text-text-muted">
            Inventory Analytics System &copy; {new Date().getFullYear()} &mdash; Final Year Project
          </div>
        </footer>
      </div>

      {/* Toast */}
      {toast && (
        <Toast
          key={toast.id}
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

export default App
