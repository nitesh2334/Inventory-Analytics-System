import { useState, useEffect, useCallback } from 'react'

export default function SupplierForm({ onSupplierCreated }) {
  const [form, setForm] = useState({
    supplier_name: '',
    contact_name: '',
    contact_email: '',
    phone: '',
    address: '',
  })
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const fetchSuppliers = useCallback(async () => {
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
  }, [])

  useEffect(() => { fetchSuppliers() }, [fetchSuppliers])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const res = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'Failed to create supplier')
      }
      setForm({ supplier_name: '', contact_name: '', contact_email: '', phone: '', address: '' })
      if (onSupplierCreated) onSupplierCreated()
      fetchSuppliers()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Add Supplier Form */}
      <div className="bg-surface rounded-xl shadow-sm border border-border p-6">
        <h2 className="text-lg font-semibold text-text mb-5">Add New Supplier</h2>
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-danger">{error}</div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text mb-1">Supplier Name <span className="text-danger">*</span></label>
              <input type="text" name="supplier_name" value={form.supplier_name} onChange={handleChange} required placeholder="e.g. Tech Distributors Inc." className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition" />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Contact Name</label>
              <input type="text" name="contact_name" value={form.contact_name} onChange={handleChange} placeholder="e.g. John Doe" className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition" />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Contact Email</label>
              <input type="email" name="contact_email" value={form.contact_email} onChange={handleChange} placeholder="e.g. john@example.com" className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition" />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Phone</label>
              <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="e.g. +91 9876543210" className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-text mb-1">Address</label>
            <textarea name="address" value={form.address} onChange={handleChange} rows={2} placeholder="Optional address..." className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition resize-none" />
          </div>
          <button type="submit" disabled={submitting} className="w-full sm:w-auto px-5 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-hover disabled:opacity-50 transition cursor-pointer">
            {submitting ? 'Adding...' : 'Add Supplier'}
          </button>
        </form>
      </div>

      {/* Supplier Directory */}
      <div className="bg-surface rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text">Supplier Directory</h2>
          <span className="text-xs text-text-muted bg-secondary px-2.5 py-1 rounded-full font-medium">
            {suppliers.length} {suppliers.length === 1 ? 'supplier' : 'suppliers'}
          </span>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-text-muted">Loading suppliers...</div>
        ) : suppliers.length === 0 ? (
          <div className="p-8 text-center">
            <div className="text-4xl mb-3">🏢</div>
            <h3 className="text-lg font-medium text-text mb-1">No Suppliers Yet</h3>
            <p className="text-sm text-text-muted">Add your first supplier using the form above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-secondary text-text-muted text-xs uppercase tracking-wider">
                  <th className="text-left px-5 py-3 font-medium">Name</th>
                  <th className="text-left px-5 py-3 font-medium">Contact</th>
                  <th className="text-left px-5 py-3 font-medium">Email</th>
                  <th className="text-left px-5 py-3 font-medium">Phone</th>
                  <th className="text-left px-5 py-3 font-medium">Address</th>
                  <th className="text-left px-5 py-3 font-medium">Added</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {suppliers.map((s) => (
                  <tr key={s.supplier_id} className="hover:bg-primary-light/40 transition">
                    <td className="px-5 py-3.5 font-medium text-text">{s.supplier_name}</td>
                    <td className="px-5 py-3.5 text-text-muted">{s.contact_name || '—'}</td>
                    <td className="px-5 py-3.5 text-text-muted">{s.contact_email || '—'}</td>
                    <td className="px-5 py-3.5 text-text-muted">{s.phone || '—'}</td>
                    <td className="px-5 py-3.5 text-text-muted max-w-[200px] truncate">{s.address || '—'}</td>
                    <td className="px-5 py-3.5 text-text-muted text-xs">{new Date(s.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
