import { useState, useEffect } from 'react'
import SearchableSelect from './SearchableSelect'

export default function ProductForm({ onProductCreated }) {
  const [form, setForm] = useState({
    product_name: '',
    sku: '',
    description: '',
    price: '',
    purchase_price: '',
    quantity_in_stock: '',
    supplier_id: '',
    low_stock_threshold: '10',
  })
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchSuppliers = async () => {
      setLoading(true)
      try {
        const res = await fetch('/api/suppliers')
        if (!res.ok) throw new Error('Failed to load suppliers')
        const data = await res.json()
        setSuppliers(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    fetchSuppliers()
  }, [])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSupplierChange = (val) => {
    setForm({ ...form, supplier_id: val || '' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          price: parseFloat(form.price),
          purchase_price: parseFloat(form.purchase_price) || 0,
          quantity_in_stock: parseInt(form.quantity_in_stock, 10) || 0,
          low_stock_threshold: parseInt(form.low_stock_threshold, 10) || 10,
          supplier_id: form.supplier_id ? parseInt(form.supplier_id, 10) : null,
        }),
      })

      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'Failed to create product')
      }

      setForm({
        product_name: '',
        sku: '',
        description: '',
        price: '',
        purchase_price: '',
        quantity_in_stock: '',
        supplier_id: '',
        low_stock_threshold: '10',
      })

      if (onProductCreated) onProductCreated()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const supplierOptions = suppliers.map((s) => ({
    label: s.supplier_name,
    value: s.supplier_id,
  }))

  return (
    <div className="bg-surface rounded-xl shadow-sm border border-border p-6">
      <h2 className="text-lg font-semibold text-text mb-5">Add New Product</h2>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-danger">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Product Name <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              name="product_name"
              value={form.product_name}
              onChange={handleChange}
              required
              placeholder="e.g. Wireless Keyboard"
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-1">SKU</label>
            <input
              type="text"
              name="sku"
              value={form.sku}
              onChange={handleChange}
              placeholder="e.g. KB-001"
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Price <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              name="price"
              value={form.price}
              onChange={handleChange}
              required
              placeholder="0.00"
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Purchase Cost <span className="text-xs text-text-muted font-normal">(per unit)</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              name="purchase_price"
              value={form.purchase_price}
              onChange={handleChange}
              placeholder="0.00"
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-1">Quantity</label>
            <input
              type="number"
              min="0"
              name="quantity_in_stock"
              value={form.quantity_in_stock}
              onChange={handleChange}
              placeholder="0"
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Low Stock Alert Threshold
            </label>
            <input
              type="number"
              min="1"
              name="low_stock_threshold"
              value={form.low_stock_threshold}
              onChange={handleChange}
              placeholder="10"
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-text mb-1">Supplier</label>
          {loading ? (
            <div className="px-3 py-2 border border-border rounded-lg text-sm text-text-muted" style={{ backgroundColor: 'var(--color-skeleton)' }}>
              Loading suppliers...
            </div>
          ) : (
            <SearchableSelect
              options={supplierOptions}
              value={form.supplier_id}
              onChange={handleSupplierChange}
              placeholder="Type supplier name..."
              labelKey="label"
              valueKey="value"
            />
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-text mb-1">Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            placeholder="Optional product description..."
            className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto px-5 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
        >
          {submitting ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Adding...
            </span>
          ) : (
            'Add Product'
          )}
        </button>
      </form>
    </div>
  )
}
