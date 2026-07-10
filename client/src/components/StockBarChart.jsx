import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

const COLORS = ['#6366f1', '#8b5cf6', '#a78bfa', '#818cf8', '#6366f1', '#4f46e5', '#4338ca', '#7c3aed', '#6d28d9', '#5b21b6']

export default function StockBarChart({ data, loading }) {
  if (loading) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
        <div className="h-5 w-40 rounded animate-pulse mb-6" style={{ backgroundColor: 'var(--color-skeleton)' }} />
        <div className="h-64 rounded animate-pulse" style={{ backgroundColor: 'var(--color-skeleton)' }} />
      </div>
    )
  }

  if (!data || data.stock_levels.length === 0) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
        <h3 className="text-sm font-semibold text-text mb-1">Stock Levels</h3>
        <p className="text-xs text-text-muted mb-4">Per product inventory count</p>
        <div className="h-64 flex items-center justify-center text-sm text-text-muted">
          No product data to visualize
        </div>
      </div>
    )
  }

  const chartData = data.stock_levels.map((p) => ({
    name: p.product_name.length > 18 ? p.product_name.slice(0, 18) + '…' : p.product_name,
    stock: p.quantity_in_stock,
  }))

  return (
    <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-semibold text-text">Stock Levels</h3>
        <span className="text-[10px] text-text-muted bg-secondary px-2 py-0.5 rounded-full">
          Per product
        </span>
      </div>
      <p className="text-xs text-text-muted mb-4">Inventory count across all products</p>

      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: 'var(--color-chart-tick)' }}
            axisLine={{ stroke: 'var(--color-chart-grid)' }}
            tickLine={false}
            interval={0}
            angle={-25}
            textAnchor="end"
            height={60}
          />
          <YAxis
            tick={{ fontSize: 11, fill: 'var(--color-chart-tick)' }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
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
            cursor={{ fill: 'var(--color-chart-grid)' }}
          />
          <Bar dataKey="stock" radius={[4, 4, 0, 0]} maxBarSize={40}>
            {chartData.map((_, idx) => (
              <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
