import { useState, useEffect, useCallback } from 'react'
import SearchableSelect from './SearchableSelect'

export default function PurchaseForm({ onPurchaseCompleted, refreshTrigger }) {
  const [form, setForm] = useState({
    supplier_id: '',
    product_id: '',
    quantity: '',
    purchase_price: '',
  })
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  // ── Fetch suppliers & products ──
  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [supRes, prodRes] = await Promise.all([
        fetch('/api/suppliers'),
        fetch('/api/products'),
      ])
      if (!supRes.ok || !prodRes.ok) throw new Error('Failed to load data')
      const [suppliersData, productsData] = await Promise.all([
        supRes.json(),
        prodRes.json(),
      ])
      setSuppliers(suppliersData)
      setProducts(productsData)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData, refreshTrigger])

  const selectedProduct = products.find(
    (p) => p.product_id === parseInt(form.product_id, 10)
  )

  // ── Auto-fill purchase_price when product changes ──
  useEffect(() => {
    if (selectedProduct) {
      setForm((prev) => ({
        ...prev,
        purchase_price: String(selectedProduct.purchase_price || 0),
      }))
    }
  }, [form.product_id]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError(null)
    setSuccess(null)
  }

  const handleSupplierChange = (val) => {
    setForm((prev) => ({ ...prev, supplier_id: val || '' }))
    setError(null)
    setSuccess(null)
  }

  const handleProductChange = (val) => {
    setForm((prev) => ({ ...prev, product_id: val || '' }))
    setError(null)
    setSuccess(null)
  }

  // ── Submit purchase ──
  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setSuccess(null)

    const productId = parseInt(form.product_id, 10)
    const qty = parseInt(form.quantity, 10)
    const price = parseFloat(form.purchase_price)

    if (!productId || !qty || qty < 1) {
      setError('Please select a product and enter a valid quantity')
      setSubmitting(false)
      return
    }

    try {
      // Increment stock via existing add-stock route
      const res = await fetch(`/api/products/${productId}/add-stock`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: qty,
          reason: 'Supplier Purchase',
          purchase_price: price,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to record purchase')
      }

      if (onPurchaseCompleted) onPurchaseCompleted()

      setSuccess(
        `Purchase recorded! +${qty} × "${data.product_name}" added to inventory`
      )

      // Reset form — keep supplier for repeat purchase
      setForm((prev) => ({
        supplier_id: prev.supplier_id,
        product_id: '',
        quantity: '',
        purchase_price: '',
      }))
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

  const productOptions = products.map((p) => ({
    label: p.product_name,
    value: p.product_id,
    quantity_in_stock: p.quantity_in_stock,
    purchase_price: p.purchase_price,
    price: p.price,
  }))

  return (
    <div className="bg-surface rounded-xl shadow-sm border border-border p-6">
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2 rounded-lg bg-sky-100 text-sky-700">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-text">Purchase Order</h2>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-danger flex items-start gap-2">
          <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700 flex items-start gap-2">
          <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Supplier selection */}
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Supplier <span className="text-danger">*</span>
            </label>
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

          {/* Product selection */}
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Product <span className="text-danger">*</span>
            </label>
            {loading ? (
              <div className="px-3 py-2 border border-border rounded-lg text-sm text-text-muted" style={{ backgroundColor: 'var(--color-skeleton)' }}>
                Loading products...
              </div>
            ) : (
              <SearchableSelect
                options={productOptions}
                value={form.product_id}
                onChange={handleProductChange}
                placeholder="Type product name..."
                labelKey="label"
                valueKey="value"
              />
            )}
            {selectedProduct && (
              <p className="mt-1 text-[10px] text-text-muted flex items-center gap-2">
                <span>Current stock: <strong className="text-text">{selectedProduct.quantity_in_stock}</strong></span>
                <span className="w-1 h-1 rounded-full bg-text-muted/30" />
                <span>Sale price: <strong className="text-text">₹{Number(selectedProduct.price).toLocaleString('en-IN')}</strong></span>
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Quantity Purchased <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              min="1"
              name="quantity"
              value={form.quantity}
              onChange={handleChange}
              required
              placeholder="e.g. 50"
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          </div>

          {/* Purchase Price per unit */}
          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Purchase Price (per unit) <span className="text-danger">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-text-muted text-sm pointer-events-none">₹</span>
              <input
                type="number"
                step="0.01"
                min="0"
                name="purchase_price"
                value={form.purchase_price}
                onChange={handleChange}
                required
                placeholder="0.00"
                className="w-full pl-7 pr-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
              />
            </div>
            {selectedProduct && (
              <p className="mt-1 text-[10px] text-text-muted flex items-center gap-2">
                <span>Previous cost: <strong className="text-text">₹{Number(selectedProduct.purchase_price || 0).toLocaleString('en-IN')}</strong></span>
                {parseFloat(form.purchase_price) !== Number(selectedProduct.purchase_price) && form.purchase_price && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
                    Updated
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {/* Total preview */}
        {form.quantity && form.purchase_price && parseInt(form.quantity) > 0 && parseFloat(form.purchase_price) > 0 && (
          <div className="flex items-center justify-between px-4 py-3 bg-sky-50 border border-sky-100 rounded-lg">
            <div>
              <span className="text-sm text-sky-700 font-medium">Purchase Total</span>
              <p className="text-[10px] text-sky-500">
                {form.quantity} units × ₹{Number(form.purchase_price).toLocaleString('en-IN')}
              </p>
            </div>
            <span className="text-lg font-bold text-sky-800">
              ₹{Number(parseInt(form.quantity) * parseFloat(form.purchase_price)).toLocaleString('en-IN')}
            </span>
          </div>
        )}

        <div className="flex gap-3 flex-wrap">
          <button
            type="submit"
            disabled={
              submitting ||
              !form.supplier_id ||
              !form.product_id ||
              !form.quantity ||
              parseInt(form.quantity) < 1 ||
              !form.purchase_price ||
              parseFloat(form.purchase_price) < 0
            }
            className="flex-1 sm:flex-none px-5 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Processing...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
                Complete Purchase
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
