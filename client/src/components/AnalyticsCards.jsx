export default function AnalyticsCards({ data, loading }) {
  const cards = [
    {
      label: 'Total Net Profit',
      value: data ? `₹${Number(data.total_profit).toLocaleString('en-IN')}` : '—',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
        </svg>
      ),
      bg: 'from-emerald-500 to-green-600',
      textColor: 'text-emerald-700',
      badgeBg: 'bg-emerald-100',
      badgeText: 'text-emerald-700',
    },
    {
      label: 'Total Inventory Value',
      value: data ? `₹${Number(data.total_inventory_value).toLocaleString('en-IN')}` : '—',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bg: 'from-teal-500 to-emerald-600',
      textColor: 'text-teal-700',
      badgeBg: 'bg-teal-100',
      badgeText: 'text-teal-700',
    },
    {
      label: 'Low Stock Alerts',
      value: data ? String(data.low_stock_count) : '—',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      ),
      bg: data?.low_stock_count > 0 ? 'from-amber-500 to-orange-600' : 'from-slate-400 to-slate-500',
      textColor: data?.low_stock_count > 0 ? 'text-amber-700' : 'text-slate-700',
      badgeBg: data?.low_stock_count > 0 ? 'bg-amber-100' : 'bg-slate-100',
      badgeText: data?.low_stock_count > 0 ? 'text-amber-700' : 'text-slate-700',
    },
    {
      label: 'Total Products',
      value: data ? String(data.total_products) : '—',
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      bg: 'from-indigo-500 to-purple-600',
      textColor: 'text-indigo-700',
      badgeBg: 'bg-indigo-100',
      badgeText: 'text-indigo-700',
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card, idx) => (
        <div
          key={idx}
          className="relative bg-surface rounded-xl shadow-sm border border-border p-5 overflow-hidden group hover:shadow-md transition-shadow"
        >
          {/* Decorative gradient bar */}
          <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.bg}`} />

          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">{card.label}</p>
              {loading ? (
                <div className="mt-2 h-7 w-24 rounded animate-pulse" style={{ backgroundColor: 'var(--color-skeleton)' }} />
              ) : (
                <p className="mt-1.5 text-2xl font-bold text-text">{card.value}</p>
              )}
            </div>
            <div className={`p-2.5 rounded-lg ${card.badgeBg} ${card.badgeText}`}>
              {card.icon}
            </div>
          </div>

          {/* Sparkline decoration */}
          <div className="mt-3 flex items-center gap-1.5">
            <span className={`text-xs font-medium ${card.textColor}`}>
              {idx === 0 && 'Revenue minus cost of goods'}
              {idx === 1 && 'Gross inventory value'}
              {idx === 2 && (data?.low_stock_count > 0 ? 'Needs attention' : 'All stocked up')}
              {idx === 3 && 'Unique SKUs in system'}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
