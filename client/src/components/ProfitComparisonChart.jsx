import { useState, useEffect } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload) return null
  const formatCurr = (v) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v)
  return (
    <div className="bg-surface border border-border rounded-lg shadow-lg px-4 py-3 text-xs">
      <p className="font-semibold text-text mb-1.5">{label}</p>
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center gap-2 text-text-muted">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
          {entry.name}: <span className="font-medium text-text">{formatCurr(entry.value)}</span>
        </div>
      ))}
      {payload.length === 2 && (
        <div className="mt-1.5 pt-1.5 border-t border-border flex items-center gap-2 text-text-muted">
          <span>Margin:</span>
          <span className="font-medium">
            {payload[0].value > 0 && payload[1].value > 0
              ? `${((payload[1].value / payload[0].value) * 100).toFixed(1)}%`
              : '—'}
          </span>
        </div>
      )}
    </div>
  )
}

export default function ProfitComparisonChart({ refreshTrigger }) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState(30)

  useEffect(() => {
    let cancelled = false
    const fetchData = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/analytics/sales-trend?days=${range}`)
        if (!res.ok) throw new Error('Failed to fetch')
        const json = await res.json()
        if (!cancelled) {
          // Safety: guard against null/undefined or non-array responses
          const raw = Array.isArray(json) ? json : []
          setData(
            raw.map((d) => ({
              date: d?.date
                ? new Date(d.date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })
                : '—',
              revenue: Number(d?.revenue) || 0,
              profit: Number(d?.profit) || 0,
            }))
          )
        }
      } catch {
        // silently fail
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchData()
    return () => { cancelled = true }
  }, [range, refreshTrigger])

  const formatY = (v) => {
    if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`
    if (v >= 1000) return `₹${(v / 1000).toFixed(0)}K`
    return `₹${v}`
  }

  if (loading) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
        <div className="h-5 w-48 rounded animate-pulse mb-6" style={{ backgroundColor: 'var(--color-skeleton)' }} />
        <div className="h-72 rounded animate-pulse" style={{ backgroundColor: 'var(--color-skeleton)' }} />
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
        <h3 className="text-sm font-semibold text-text mb-1">Revenue vs Profit</h3>
        <p className="text-xs text-text-muted mb-4">Daily sales performance comparison</p>
        <div className="h-72 flex flex-col items-center justify-center gap-3 text-sm text-text-muted">
          <svg className="w-10 h-10 text-text-muted/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
          </svg>
          <span>No sales data available for profit calculation yet</span>
          <span className="text-[11px] text-text-muted/60">Sales will appear here once you record transactions</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
        <div>
          <h3 className="text-sm font-semibold text-text">Revenue vs Profit</h3>
          <p className="text-xs text-text-muted">Daily comparison across selected period</p>
        </div>
        <div className="flex items-center gap-1 bg-secondary rounded-lg p-0.5">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setRange(d)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition cursor-pointer ${
                range === d
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 5 }} barGap={2} barCategoryGap="20%">
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: 'var(--color-chart-tick)' }}
            axisLine={{ stroke: 'var(--color-chart-grid)' }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tickFormatter={formatY}
            tick={{ fontSize: 10, fill: 'var(--color-chart-tick)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--color-chart-grid)' }} />
          <Legend
            wrapperStyle={{ fontSize: '11px', color: 'var(--color-chart-tick)', paddingTop: '4px' }}
          />
          <Bar
            dataKey="revenue"
            name="Revenue"
            fill="#6366f1"
            radius={[3, 3, 0, 0]}
            maxBarSize={24}
          />
          <Bar
            dataKey="profit"
            name="Net Profit"
            fill="#10b981"
            radius={[3, 3, 0, 0]}
            maxBarSize={24}
          />
        </BarChart>
      </ResponsiveContainer>

      {/* Summary stats */}
      <div className="mt-4 pt-3 border-t border-border grid grid-cols-2 gap-3 text-xs">
        <div>
          <span className="text-text-muted">Total Revenue</span>
          <p className="font-semibold text-text mt-0.5">
            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
              data.reduce((s, d) => s + d.revenue, 0)
            )}
          </p>
        </div>
        <div>
          <span className="text-text-muted">Total Net Profit</span>
          <p className="font-semibold text-success mt-0.5">
            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
              data.reduce((s, d) => s + d.profit, 0)
            )}
          </p>
        </div>
      </div>
    </div>
  )
}
