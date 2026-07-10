import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

const COLORS = ['#6366f1', '#f59e0b', '#22c55e', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316', '#14b8a6', '#6b7280']

export default function SupplierPieChart({ data, loading }) {
  if (loading) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
        <div className="h-5 w-48 rounded animate-pulse mb-6" style={{ backgroundColor: 'var(--color-skeleton)' }} />
        <div className="h-64 rounded-full animate-pulse mx-auto max-w-[260px]" style={{ backgroundColor: 'var(--color-skeleton)' }} />
      </div>
    )
  }

  if (!data || data.supplier_distribution.length === 0) {
    return (
      <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
        <h3 className="text-sm font-semibold text-text mb-1">Inventory by Supplier</h3>
        <p className="text-xs text-text-muted mb-4">Value distribution across suppliers</p>
        <div className="h-64 flex items-center justify-center text-sm text-text-muted">
          {data?.total_products > 0
            ? 'Products have no supplier assigned'
            : 'No product data to visualize'}
        </div>
      </div>
    )
  }

  const chartData = data.supplier_distribution.map((s) => ({
    name: s.supplier_name,
    value: Number(s.total_value),
    products: s.total_products,
  }))

  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact' }).format(val)

  return (
    <div className="bg-surface rounded-xl shadow-sm border border-border p-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-semibold text-text">Inventory by Supplier</h3>
        <span className="text-[10px] text-text-muted bg-secondary px-2 py-0.5 rounded-full">
          Value breakdown
        </span>
      </div>
      <p className="text-xs text-text-muted mb-2">Distribution of inventory value per supplier</p>

      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={3}
            dataKey="value"
          >
            {chartData.map((_, idx) => (
              <Cell key={idx} fill={COLORS[idx % COLORS.length]} stroke="transparent" />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: 'var(--color-tooltip-bg)',
              border: '1px solid var(--color-tooltip-border)',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
              fontSize: '12px',
              color: 'var(--color-text)',
            }}
            formatter={(val, name) => [formatCurrency(val), name]}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(val) => (
              <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{val}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
