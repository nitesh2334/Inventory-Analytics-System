import { useState, useEffect } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

export default function SalesTrendChart({ refreshTrigger }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState(30) // 7 | 30 | 90

  useEffect(() => {
    const fetchTrend = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/analytics/sales-trend?days=${range}`)
        if (!res.ok) throw new Error('Failed to fetch sales trend')
        const json = await res.json()
        const raw = Array.isArray(json) ? json : []
        setData(raw)
      } catch {
        // silently fail
      } finally {
        setLoading(false)
      }
    }
    fetchTrend()
  }, [range, refreshTrigger])

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(val)

  if (loading) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
        <div className="h-5 w-40 rounded animate-pulse mb-6" style={{ backgroundColor: 'var(--color-skeleton)' }} />
        <div className="h-64 rounded animate-pulse" style={{ backgroundColor: 'var(--color-skeleton)' }} />
      </div>
    )
  }

  const chartData = (data || []).map((d) => ({
    date: d?.date
      ? new Date(d.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
      : '—',
    revenue: Number(d?.revenue) || 0,
    transactions: d?.transaction_count || 0,
  }))

  const totalRevenue = chartData.reduce((sum, d) => sum + d.revenue, 0)

  return (
    <div className="bg-surface rounded-xl shadow-sm border border-border p-5 sm:col-span-2">
      <div className="flex items-center justify-between mb-1">
        <div>
          <h3 className="text-sm font-semibold text-text">Sales Trend</h3>
          <p className="text-xs text-text-muted">
            {totalRevenue > 0
              ? `Total: ${formatCurrency(totalRevenue)}`
              : 'Daily revenue over time'}
          </p>
        </div>
        <div className="flex gap-1">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setRange(d)}
              className={`px-2 py-1 text-[10px] font-medium rounded-md transition cursor-pointer ${
                range === d
                  ? 'bg-primary text-white'
                  : 'bg-secondary text-text-muted hover:bg-primary-light hover:text-primary'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center gap-3 text-sm text-text-muted">
          <svg className="w-10 h-10 text-text-muted/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
          </svg>
          <span>No sales data available yet</span>
          <span className="text-[11px] text-text-muted/60">Record a sale to see revenue trends here</span>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: 'var(--color-chart-tick)' }}
              axisLine={{ stroke: 'var(--color-chart-grid)' }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'var(--color-chart-tick)' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip
              contentStyle={{
                background: 'var(--color-tooltip-bg)',
                border: '1px solid var(--color-tooltip-border)',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                fontSize: '12px',
                color: 'var(--color-text)',
              }}
              formatter={(val, name) => [formatCurrency(val), name === 'revenue' ? 'Revenue' : 'Transactions']}
              labelFormatter={(label) => `Date: ${label}`}
            />
            <Line
              type="monotone"
              dataKey="revenue"
              stroke="#6366f1"
              strokeWidth={2}
              dot={{ r: 3, fill: '#6366f1', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#6366f1', stroke: '#fff', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
