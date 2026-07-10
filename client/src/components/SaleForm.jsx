import { useState, useEffect, useCallback, useRef } from 'react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import SearchableSelect from './SearchableSelect'

export default function SaleForm({ onSaleRecorded, refreshTrigger }) {
  const [form, setForm] = useState({
    product_id: '',
    quantity_sold: '',
    sale_date: new Date().toISOString().split('T')[0],
    customer_name: '',
    customer_phone: '',
    customer_email: '',
  })
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [liveStock, setLiveStock] = useState(null) // fresh stock for selected product
  const isFirstRender = useRef(true)

  // ── Fetch all products (full list for SearchableSelect) ──
  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/products')
      if (!res.ok) throw new Error('Failed to load products')
      const data = await res.json()
      setProducts(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial fetch + re-fetch on global refreshTrigger
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      fetchProducts()
    } else {
      fetchProducts()
    }
  }, [fetchProducts, refreshTrigger])

  // ── Fetch fresh live stock when product selection changes ──
  useEffect(() => {
    const pid = parseInt(form.product_id, 10)
    if (!pid) {
      setLiveStock(null)
      return
    }
    let cancelled = false
    const fetchStock = async () => {
      try {
        const res = await fetch(`/api/products`)
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled) {
          const match = data.find((p) => p.product_id === pid)
          setLiveStock(match ? match.quantity_in_stock : null)
        }
      } catch {
        // silently fail — degraded UX but not breaking
      }
    }
    fetchStock()
    return () => { cancelled = true }
  }, [form.product_id])

  const selectedProduct = products.find((p) => p.product_id === parseInt(form.product_id))

  // The stock displayed to the user — liveStock wins, falls back to products array
  const displayStock = liveStock !== null ? liveStock : selectedProduct?.quantity_in_stock ?? 0

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError(null)
    setSuccess(null)
  }

  const handleProductChange = useCallback((val) => {
    setForm((prev) => ({ ...prev, product_id: val || '' }))
    setError(null)
    setSuccess(null)
  }, [])

  // ── Generate invoice PDF from sale data ──
  const generateInvoice = useCallback((saleData) => {
    if (!saleData) return

    const doc = new jsPDF({ unit: 'mm', format: 'a4' })
    const pageWidth = 210
    const margin = 20

    // Store Header
    doc.setFillColor(99, 102, 241)
    doc.rect(0, 0, pageWidth, 42, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(22)
    doc.setFont('helvetica', 'bold')
    doc.text('INVENTORY ANALYTICS', margin, 18)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text('123 Business Avenue, Tech Park, Bengaluru - 560001', margin, 27)
    doc.text('GST: 29ABCDE1234F1Z5  |  PAN: ABCDE1234F', margin, 34)

    // Invoice Title
    doc.setTextColor(30, 41, 59)
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text('TAX INVOICE', pageWidth - margin, 52, { align: 'right' })

    // Meta
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    const invoiceNo = `INV-${String(saleData.sale_id).padStart(5, '0')}`
    const invDate = new Date(saleData.sale_date || saleData.created_at).toLocaleDateString('en-IN', {
      year: 'numeric', month: 'long', day: 'numeric',
    })
    doc.text(`Invoice No:  ${invoiceNo}`, pageWidth - margin, 60, { align: 'right' })
    doc.text(`Date:        ${invDate}`, pageWidth - margin, 66, { align: 'right' })

    // Divider
    doc.setDrawColor(226, 232, 240)
    doc.setLineWidth(0.5)
    doc.line(margin, 72, pageWidth - margin, 72)

    // Bill To
    let y = 82
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(99, 102, 241)
    doc.text('BILL TO', margin, y)
    y += 6
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(30, 41, 59)
    doc.text(saleData.customer_name || 'Walk-in Customer', margin, y)
    y += 5
    if (saleData.customer_phone) {
      doc.setFontSize(9)
      doc.setTextColor(100, 116, 139)
      doc.text(`Phone: ${saleData.customer_phone}`, margin, y)
      y += 4.5
    }
    if (saleData.customer_email) {
      doc.setFontSize(9)
      doc.setTextColor(100, 116, 139)
      doc.text(`Email: ${saleData.customer_email}`, margin, y)
      y += 4.5
    }

    // Itemized Table
    const unitPrice = Number(saleData.unit_price)
    const qty = saleData.quantity_sold
    const totalAmt = Number(saleData.total_amount)

    autoTable(doc, {
      startY: y + 6,
      theme: 'grid',
      head: [
        [
          { content: '#', styles: { halign: 'center', cellWidth: 10 } },
          { content: 'DESCRIPTION', styles: { cellWidth: 'auto' } },
          { content: 'HSN/SKU', styles: { halign: 'center', cellWidth: 30 } },
          { content: 'QTY', styles: { halign: 'center', cellWidth: 16 } },
          { content: 'RATE (₹)', styles: { halign: 'right', cellWidth: 28 } },
          { content: 'AMOUNT (₹)', styles: { halign: 'right', cellWidth: 32 } },
        ],
      ],
      body: [
        [
          { content: '1', styles: { halign: 'center' } },
          { content: saleData.product_name || 'Product', styles: { fontStyle: 'bold' } },
          { content: saleData.sku || '—', styles: { halign: 'center', fontStyle: 'bold' } },
          { content: qty, styles: { halign: 'center' } },
          { content: `₹${unitPrice.toLocaleString('en-IN')}`, styles: { halign: 'right' } },
          { content: `₹${totalAmt.toLocaleString('en-IN')}`, styles: { halign: 'right', fontStyle: 'bold' } },
        ],
      ],
      foot: [
        [
          { content: '', colSpan: 4 },
          { content: 'SUBTOTAL', styles: { halign: 'right', fontStyle: 'bold', fontSize: 9, textColor: [30, 41, 59] } },
          { content: `₹${totalAmt.toLocaleString('en-IN')}`, styles: { halign: 'right', fontStyle: 'bold', fontSize: 9, textColor: [99, 102, 241] } },
        ],
        [
          { content: '', colSpan: 4 },
          { content: 'GST (18%)', styles: { halign: 'right', fontStyle: 'bold', fontSize: 9, textColor: [100, 116, 139] } },
          { content: `₹${(totalAmt * 0.18).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`, styles: { halign: 'right', fontStyle: 'bold', fontSize: 9, textColor: [100, 116, 139] } },
        ],
        [
          { content: '', colSpan: 4 },
          { content: 'TOTAL', styles: { halign: 'right', fontStyle: 'bold', fontSize: 12, textColor: [30, 41, 59] } },
          { content: `₹${(totalAmt * 1.18).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`, styles: { halign: 'right', fontStyle: 'bold', fontSize: 12, textColor: [99, 102, 241] } },
        ],
      ],
      headStyles: { fillColor: [99, 102, 241], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
      footStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: margin, right: margin },
    })

    // Amount in Words
    const tableEndY = doc.lastAutoTable.finalY + 10
    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(30, 41, 59)
    doc.text('Amount in Words:', margin, tableEndY)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text(`Rupees ${numberToWords(totalAmt * 1.18)} Only`, margin, tableEndY + 5)

    // Signature
    const sigY = tableEndY + 22
    doc.setFontSize(8)
    doc.setTextColor(148, 163, 184)
    doc.text('Terms & Conditions:', margin, sigY)
    doc.text('1. Goods once sold will not be taken back.', margin, sigY + 4)
    doc.text('2. Payment is due within 15 days from invoice date.', margin, sigY + 8)
    doc.text('3. This is a computer-generated invoice.', margin, sigY + 12)

    doc.setDrawColor(148, 163, 184)
    doc.setLineWidth(0.3)
    const sigLineX = pageWidth - margin - 40
    doc.line(sigLineX, sigY, sigLineX + 40, sigY)
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text('Authorised Signatory', sigLineX + 20, sigY + 4, { align: 'center' })

    // Footer
    doc.setFillColor(248, 250, 252)
    doc.rect(0, 285, pageWidth, 12, 'F')
    doc.setFontSize(7)
    doc.setTextColor(148, 163, 184)
    doc.text('Thank you for your business!  |  Inventory Analytics System  |  invoice@inventoryanalytics.com', pageWidth / 2, 293, { align: 'center' })

    const saleId = saleData.sale_id || Date.now()
    doc.save(`invoice_${saleId}.pdf`)
  }, [])

  // ── Submit sale ──
  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setSuccess(null)

    const qty = parseInt(form.quantity_sold, 10)

    // Client-side stock check against live stock before submission
    if (qty > displayStock) {
      setError(`Insufficient stock. Available: ${displayStock}, requested: ${qty}`)
      setSubmitting(false)
      return
    }

    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: parseInt(form.product_id, 10),
          quantity_sold: qty,
          sale_date: form.sale_date || undefined,
          customer_name: form.customer_name || undefined,
          customer_phone: form.customer_phone || undefined,
          customer_email: form.customer_email || undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to record sale')
      }

      setSuccess(
        `Sale recorded! ${data.quantity_sold} × ${data.product_name} for ₹${Number(data.total_amount).toLocaleString('en-IN')}`
      )

      // Update live stock with the backend's confirmed count
      if (data.updated_quantity_in_stock !== undefined) {
        setLiveStock(data.updated_quantity_in_stock)
      }

      // Reset quantity for quick repeat sale of same product
      setForm((prev) => ({
        ...prev,
        quantity_sold: '',
      }))

      if (onSaleRecorded) onSaleRecorded()

      // ── Auto-generate invoice immediately after successful sale ──
      generateInvoice(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const maxQuantity = displayStock
  const productOptions = products.map((p) => ({
    label: p.product_name,
    value: p.product_id,
    quantity_in_stock: p.quantity_in_stock,
    price: p.price,
  }))

  return (
    <div className="bg-surface rounded-xl shadow-sm border border-border p-6">
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-text">Record a Sale</h2>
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
          <span className="text-[10px] text-emerald-500 ml-auto">Invoice downloaded ✓</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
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
                <span>Available stock: <strong className="text-text">{displayStock}</strong></span>
                <span className="w-1 h-1 rounded-full bg-text-muted/30" />
                <span>Price per unit: <strong className="text-text">₹{Number(selectedProduct.price).toLocaleString('en-IN')}</strong></span>
                {liveStock !== null && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-primary-light text-primary font-medium">
                    Live
                  </span>
                )}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-1">
              Quantity <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              min="1"
              max={maxQuantity || 1}
              name="quantity_sold"
              value={form.quantity_sold}
              onChange={handleChange}
              required
              placeholder="1"
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
            {form.quantity_sold && parseInt(form.quantity_sold) > maxQuantity && (
              <p className="mt-1 text-[10px] text-danger">Exceeds available stock ({maxQuantity})</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-text mb-1">Sale Date</label>
            <input
              type="date"
              name="sale_date"
              value={form.sale_date}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
            />
          </div>
        </div>

        {/* Customer Billing Details */}
        <div className="border-t border-border pt-4">
          <div className="flex items-center gap-2 mb-3">
            <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            <h3 className="text-sm font-semibold text-text">Customer Billing Details</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-text mb-1">Customer Name</label>
              <input
                type="text"
                name="customer_name"
                value={form.customer_name}
                onChange={handleChange}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Contact Phone</label>
              <input
                type="tel"
                name="customer_phone"
                value={form.customer_phone}
                onChange={handleChange}
                placeholder="e.g. +91 9876543210"
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Email</label>
              <input
                type="email"
                name="customer_email"
                value={form.customer_email}
                onChange={handleChange}
                placeholder="e.g. rahul@example.com"
                className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
              />
            </div>
          </div>
        </div>

        {/* Total preview */}
        {selectedProduct && form.quantity_sold && parseInt(form.quantity_sold) > 0 && parseInt(form.quantity_sold) <= maxQuantity && (
          <div className="flex items-center justify-between px-4 py-3 bg-indigo-50 border border-indigo-100 rounded-lg">
            <div>
              <span className="text-sm text-indigo-700 font-medium">Total Amount</span>
              <p className="text-[10px] text-indigo-500">incl. 18% GST: ₹{Number(selectedProduct.price * parseInt(form.quantity_sold) * 1.18).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
            </div>
            <span className="text-lg font-bold text-indigo-800">
              ₹{Number(selectedProduct.price * parseInt(form.quantity_sold)).toLocaleString('en-IN')}
            </span>
          </div>
        )}

        <div className="flex gap-3 flex-wrap">
          <button
            type="submit"
            disabled={submitting || !form.product_id || !form.quantity_sold || parseInt(form.quantity_sold) > maxQuantity}
            className="flex-1 sm:flex-none px-5 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer flex items-center justify-center gap-2"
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
                Complete Sale & Download Invoice
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

/**
 * Converts a number to Indian Rupees words (e.g. 1250 → One Thousand Two Hundred Fifty)
 */
function numberToWords(num) {
  const single = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  const convertBelow1000 = (n) => {
    if (n === 0) return ''
    let result = ''
    if (n >= 100) {
      result += single[Math.floor(n / 100)] + ' Hundred '
      n %= 100
    }
    if (n >= 20) {
      result += tens[Math.floor(n / 10)] + ' '
      n %= 10
    } else if (n >= 10) {
      result += teens[n - 10] + ' '
      n = 0
    }
    if (n > 0) {
      result += single[n] + ' '
    }
    return result.trim()
  }

  if (num === 0) return 'Zero'
  const numStr = Math.round(num).toString()
  const len = numStr.length

  let words = ''
  if (len > 7) words += convertBelow1000(parseInt(numStr.slice(0, len - 7))) + ' Crore '
  if (len > 5) {
    const rem = len > 7 ? numStr.slice(len - 7, len - 5) : numStr.slice(0, len - 5)
    words += convertBelow1000(parseInt(rem)) + ' Lakh '
  }
  if (len > 3) {
    const rem = len > 5 ? numStr.slice(len - 5, len - 3) : numStr.slice(0, len - 3)
    words += convertBelow1000(parseInt(rem)) + ' Thousand '
  }
  if (len > 2) {
    const rem = len > 3 ? numStr.slice(len - 3, len - 2) : numStr.slice(0, len - 2)
    words += convertBelow1000(parseInt(rem)) + ' Hundred '
  }
  if (len >= 1) words += convertBelow1000(parseInt(numStr.slice(-2)))
  return words.replace(/\s+/g, ' ').trim()
}
