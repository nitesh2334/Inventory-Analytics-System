import { useState, useEffect, useCallback } from 'react'

export default function LowStockPanel({ refreshTrigger }) {
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [collapsed, setCollapsed] = useState(false)

  const fetchLowStock = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/products')
      if (!res.ok) throw new Error('Failed to fetch products')
      const data = await res.json()
      const filtered = data
        .filter((p) => p.quantity_in_stock < (p.low_stock_threshold || 10))
        .sort((a, b) => a.quantity_in_stock - b.quantity_in_stock)
      setLowStockProducts(filtered)
    } catch {
      // Silently fail — this is a secondary UI element
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLowStock()
  }, [fetchLowStock, refreshTrigger])

  const getBadge = (stock, threshold) => {
    const t = threshold || 10
    if (stock === 0) {
      return {
        bg: 'bg-red-100',
        text: 'text-red-700',
        dot: 'bg-red-500',
        label: 'Out of Stock',
      }
    }
    if (stock < t * 0.3) {
      return {
        bg: 'bg-amber-100',
        text: 'text-amber-700',
        dot: 'bg-amber-500',
        label: 'Critical',
      }
    }
    return {
      bg: 'bg-orange-100',
      text: 'text-orange-700',
      dot: 'bg-orange-400',
      label: 'Low Stock',
    }
  }

  return (
    <div className="bg-surface rounded-xl shadow-sm border border-border overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between p-4 hover:bg-secondary transition cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            {lowStockProducts.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 flex items-center justify-center bg-red-500 text-white text-[9px] font-bold rounded-full leading-none">
                {lowStockProducts.length > 9 ? '9+' : lowStockProducts.length}
              </span>
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-text">Low Stock Alerts</h3>
            <p className="text-[10px] text-text-muted">
              {loading
                ? 'Checking...'
                : lowStockProducts.length === 0
                  ? 'All products sufficiently stocked'
                  : `${lowStockProducts.length} product${lowStockProducts.length > 1 ? 's' : ''} below threshold`}
            </p>
          </div>
        </div>
        <svg
          className={`w-4 h-4 text-text-muted transition-transform duration-200 ${collapsed ? '' : 'rotate-180'}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
        </svg>
      </button>

      {/* Content */}
      {!collapsed && (
        <div className="border-t border-border">
          {loading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--color-skeleton)' }} />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 rounded animate-pulse w-3/4" style={{ backgroundColor: 'var(--color-skeleton)' }} />
                    <div className="h-2.5 rounded animate-pulse w-1/4" style={{ backgroundColor: 'var(--color-skeleton)' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : lowStockProducts.length === 0 ? (
            <div className="p-6 text-center">
              <div className="text-3xl mb-2">✅</div>
              <p className="text-sm text-text-muted">All products are well-stocked!</p>
              <p className="text-[10px] text-text-muted mt-0.5">No items below their thresholds</p>
            </div>
          ) : (
            <div className="divide-y divide-border max-h-[320px] overflow-y-auto">
              {lowStockProducts.map((product) => {
                const badge = getBadge(product.quantity_in_stock, product.low_stock_threshold)
                return (
                  <div key={product.product_id} className="p-3.5 hover:bg-primary-light/30 transition">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-text truncate">{product.product_name}</p>
                        <p className="text-[10px] text-text-muted mt-0.5">
                          {product.sku ? `SKU: ${product.sku}` : 'No SKU'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${badge.bg} ${badge.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {product.quantity_in_stock}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${badge.bg} ${badge.text}`}>
                        {badge.label}
                      </span>
                      {product.supplier_name && (
                        <span className="text-[10px] text-text-muted">{product.supplier_name}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {lowStockProducts.length > 0 && (
            <div className="p-3 border-t" style={{ backgroundColor: 'color-mix(in srgb, var(--color-danger) 15%, transparent)', borderColor: 'var(--color-border)' }}>
              <p className="text-[10px] text-center font-medium" style={{ color: 'var(--color-danger)' }}>
                ⚠️ {lowStockProducts.filter((p) => p.quantity_in_stock === 0).length > 0
                  ? `${lowStockProducts.filter((p) => p.quantity_in_stock === 0).length} product(s) out of stock — reorder immediately!`
                  : 'Consider reordering soon to avoid stockouts'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Glowing border animation when critical */}
      {lowStockProducts.some((p) => p.quantity_in_stock === 0) && (
        <div className="absolute inset-0 rounded-xl pointer-events-none ring-1 ring-red-300/50 ring-inset" />
      )}
    </div>
  )
}
