import { useState, useEffect, useCallback } from 'react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

export default function InventoryTable({ refreshTrigger, onStockUpdated, onToast }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [adjustingStockFor, setAdjustingStockFor] = useState(null)
  const [adjustMode, setAdjustMode] = useState('add') // 'add' | 'remove'
  const [stockQuantity, setStockQuantity] = useState('')
  const [stockErrors, setStockErrors] = useState({})
  const [submittingStock, setSubmittingStock] = useState(false)
  const [editingThreshold, setEditingThreshold] = useState(null)
  const [thresholdValue, setThresholdValue] = useState('')

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/products')
      if (!res.ok) throw new Error('Failed to fetch products')
      const data = await res.json()
      setProducts(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts, refreshTrigger])

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount)

  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })

  const handleUpdateThreshold = async (productId) => {
    const val = parseInt(thresholdValue, 10)
    if (!val || val < 1) return
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ low_stock_threshold: val }),
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'Failed to update threshold')
      }
      setEditingThreshold(null)
      setThresholdValue('')
      if (onStockUpdated) onStockUpdated()
      if (onToast) onToast('success', `Low stock threshold updated to ${val}`)
    } catch (err) {
      if (onToast) onToast('error', err.message)
    }
  }

  const openStockInput = (productId, mode) => {
    setAdjustingStockFor(productId)
    setAdjustMode(mode)
    setStockQuantity('')
    setStockErrors((prev) => ({ ...prev, [productId]: null }))
  }

  const closeStockInput = (productId) => {
    setAdjustingStockFor(null)
    setStockQuantity('')
    setStockErrors((prev) => ({ ...prev, [productId]: null }))
  }

  const handleAdjustStock = async (productId) => {
    const qty = parseInt(stockQuantity, 10)
    if (!qty || qty < 1 || submittingStock) return

    const endpoint = adjustMode === 'add' ? 'add-stock' : 'remove-stock'
    const actionLabel = adjustMode === 'add' ? 'added' : 'removed'

    setSubmittingStock(true)
    setStockErrors((prev) => ({ ...prev, [productId]: null }))

    try {
      const res = await fetch(`/api/products/${productId}/${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: qty }),
      })

      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || `Failed to ${adjustMode} stock`)
      }

      const updatedProduct = await res.json()
      const productName = updatedProduct.product_name

      closeStockInput(productId)
      if (onStockUpdated) onStockUpdated()
      if (onToast) {
        onToast('success', `${qty} unit${qty > 1 ? 's' : ''} ${actionLabel} for "${productName}"`)
      }
    } catch (err) {
      setStockErrors((prev) => ({ ...prev, [productId]: err.message }))
    } finally {
      setSubmittingStock(false)
    }
  }

  const downloadPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' })

    doc.setFontSize(18)
    doc.setTextColor(99, 102, 241)
    doc.text('Inventory Report', 14, 20)

    doc.setFontSize(9)
    doc.setTextColor(100, 116, 139)
    doc.text(`Generated: ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}`, 14, 27)

    doc.setDrawColor(226, 232, 240)
    doc.setLineWidth(0.5)
    doc.line(14, 31, 283, 31)

    const tableColumn = ['#', 'Product', 'SKU', 'Sale Price (₹)', 'Purchase Cost (₹)', 'Margin %', 'Stock', 'Supplier', 'Added On']
    const tableRows = products.map((p, i) => {
      const margin = p.purchase_price > 0
        ? ((p.price - p.purchase_price) / p.purchase_price * 100).toFixed(1)
        : '—'
      return [
        i + 1,
        p.product_name,
        p.sku || '—',
        `₹${Number(p.price).toLocaleString('en-IN')}`,
        `₹${Number(p.purchase_price || 0).toLocaleString('en-IN')}`,
        margin,
        p.quantity_in_stock,
        p.supplier_name || 'N/A',
        formatDate(p.created_at),
      ]
    })

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 35,
      theme: 'grid',
      headStyles: {
        fillColor: [99, 102, 241],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 9,
        halign: 'center',
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [30, 41, 59],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        3: { halign: 'right', cellWidth: 24 },
        4: { halign: 'right', cellWidth: 24 },
        5: { halign: 'center', cellWidth: 18 },
        6: { halign: 'center', cellWidth: 16 },
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 14, right: 14 },
    })

    const finalY = doc.lastAutoTable.finalY + 10
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(
      `Total Products: ${products.length}  |  Total Value: ₹${Number(
        products.reduce((sum, p) => sum + p.price * p.quantity_in_stock, 0)
      ).toLocaleString('en-IN')}`,
      14,
      finalY
    )

    doc.save('inventory-report.pdf')
  }

  const renderStockCell = (product) => {
    const stock = product.quantity_in_stock

    // Edit mode
    if (adjustingStockFor === product.product_id) {
      const isAdd = adjustMode === 'add'
      return (
        <div className="flex items-center justify-end gap-1.5 relative">
          {/* Mode badge */}
          <span
            className={`text-[9px] font-bold uppercase ${
              isAdd ? 'text-emerald-600' : 'text-red-500'
            }`}
          >
            {isAdd ? '+' : '−'}
          </span>
          <input
            type="number"
            min="1"
            max={isAdd ? undefined : stock}
            value={stockQuantity}
            onChange={(e) => setStockQuantity(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdjustStock(product.product_id)
              if (e.key === 'Escape') closeStockInput(product.product_id)
            }}
            placeholder="Qty"
            autoFocus
            disabled={submittingStock}
            className="w-16 px-2 py-1 border border-border rounded text-xs text-center focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
          />
          {!isAdd && stockQuantity && parseInt(stockQuantity) > stock && (
            <span className="text-[8px] text-red-500 absolute -bottom-3.5 left-7 whitespace-nowrap">
              Max {stock}
            </span>
          )}
          <button
            onClick={() => handleAdjustStock(product.product_id)}
            disabled={!stockQuantity || parseInt(stockQuantity) < 1 || submittingStock || (!isAdd && parseInt(stockQuantity) > stock)}
            className={`p-1 rounded text-white transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isAdd ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-500 hover:bg-red-600'
            }`}
            title="Confirm"
          >
            {submittingStock ? (
              <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
          <button
            onClick={() => closeStockInput(product.product_id)}
            disabled={submittingStock}
            className="p-1 rounded bg-secondary text-text-muted hover:text-text hover:bg-border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title="Cancel"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          {stockErrors[product.product_id] && (
            <span className="text-[9px] text-danger absolute -bottom-4 left-0 right-0 text-center whitespace-nowrap">
              {stockErrors[product.product_id]}
            </span>
          )}
        </div>
      )
    }

    // Default: show stock number + hover buttons
    return (
      <div className="flex items-center justify-end gap-0">
        <span
          className={`inline-flex items-center gap-1 ${
            stock === 0
              ? 'text-danger'
              : stock < (product.low_stock_threshold || 10)
                ? 'text-yellow-600'
                : 'text-success'
          }`}
        >
          {stock === 0 ? (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
          {stock}
        </span>
        {/* Subtract button (red, hover reveal) */}
        <button
          onClick={() => openStockInput(product.product_id, 'remove')}
          disabled={stock === 0}
          className="p-1 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition cursor-pointer opacity-0 invisible group-hover:visible group-hover:opacity-100 scale-75 group-hover:scale-100 disabled:opacity-0 disabled:invisible"
          title="Remove Stock"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" />
          </svg>
        </button>
        {/* Add button (green, hover reveal) */}
        <button
          onClick={() => openStockInput(product.product_id, 'add')}
          className="p-1 rounded-lg bg-primary-light text-primary hover:bg-primary hover:text-white transition cursor-pointer opacity-0 invisible group-hover:visible group-hover:opacity-100 scale-75 group-hover:scale-100"
          title="Add Stock"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
        </button>
      </div>
    )
  }

  const renderThresholdCell = (product) => {
    const threshold = product.low_stock_threshold || 10
    if (editingThreshold === product.product_id) {
      return (
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min="1"
            value={thresholdValue}
            onChange={(e) => setThresholdValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleUpdateThreshold(product.product_id)
              if (e.key === 'Escape') {
                setEditingThreshold(null)
                setThresholdValue('')
              }
            }}
            placeholder={String(threshold)}
            autoFocus
            className="w-14 px-1.5 py-0.5 border border-border rounded text-[10px] text-center focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
          />
          <button
            onClick={() => handleUpdateThreshold(product.product_id)}
            disabled={!thresholdValue || parseInt(thresholdValue) < 1}
            className="p-0.5 rounded bg-primary text-white hover:bg-primary-hover disabled:opacity-40 transition cursor-pointer"
            title="Save"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </button>
          <button
            onClick={() => { setEditingThreshold(null); setThresholdValue('') }}
            className="p-0.5 rounded bg-secondary text-text-muted hover:text-text transition cursor-pointer"
            title="Cancel"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )
    }
    return (
      <button
        onClick={() => {
          setEditingThreshold(product.product_id)
          setThresholdValue(String(threshold))
        }}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-secondary text-text-muted hover:bg-primary-light hover:text-primary transition cursor-pointer"
        title="Click to change threshold"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
        </svg>
        Alert ≤ {threshold}
      </button>
    )
  }

  if (loading) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-8">
        <div className="flex items-center justify-center gap-3 text-text-muted">
          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading products...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-8">
        <div className="text-center">
          <div className="text-danger text-lg mb-2">⚠️</div>
          <p className="text-text-muted">{error}</p>
          <button
            onClick={fetchProducts}
            className="mt-3 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-hover transition cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-8">
        <div className="text-center">
          <div className="text-4xl mb-3">📦</div>
          <h3 className="text-lg font-medium text-text mb-1">No Products Yet</h3>
          <p className="text-sm text-text-muted">Add your first product using the form above.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface rounded-xl shadow-sm border border-border overflow-hidden">
      <div className="p-5 border-b border-border flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-text">Inventory</h2>
          <span className="text-xs text-text-muted bg-secondary px-2.5 py-1 rounded-full font-medium">
            {products.length} {products.length === 1 ? 'product' : 'products'}
          </span>
        </div>
        <button
          onClick={downloadPDF}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-medium hover:bg-primary-hover transition cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Download PDF Report
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-secondary text-text-muted text-xs uppercase tracking-wider">
              <th className="text-left px-5 py-3 font-medium">Product</th>
              <th className="text-left px-5 py-3 font-medium">SKU</th>
              <th className="text-right px-5 py-3 font-medium">Sale Price</th>
              <th className="text-right px-5 py-3 font-medium">Cost Price</th>
              <th className="text-right px-5 py-3 font-medium">Stock</th>
              <th className="text-center px-3 py-3 font-medium">Alert Threshold</th>
              <th className="text-left px-5 py-3 font-medium">Supplier</th>
              <th className="text-left px-5 py-3 font-medium">Added</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products.map((product) => (
              <tr key={product.product_id} className="hover:bg-primary-light/40 transition group">
                <td className="px-5 py-3.5">
                  <div className="font-medium text-text">{product.product_name}</div>
                </td>
                <td className="px-5 py-3.5 text-text-muted font-mono text-xs">
                  {product.sku || '—'}
                </td>
                <td className="px-5 py-3.5 text-right font-medium text-text">
                  {formatCurrency(product.price)}
                </td>
                <td className="px-5 py-3.5 text-right font-medium text-text">
                  {formatCurrency(product.purchase_price || 0)}
                </td>
                <td className="px-5 py-3.5 text-right">
                  {renderStockCell(product)}
                </td>
                <td className="px-3 py-3.5 text-center">
                  {renderThresholdCell(product)}
                </td>
                <td className="px-5 py-3.5 text-text-muted">
                  {product.supplier_name || (
                    <span className="text-text-muted/50 italic">N/A</span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-text-muted text-xs">
                  {formatDate(product.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
