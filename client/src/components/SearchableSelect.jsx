import { useState, useRef, useEffect, useCallback } from 'react'

export default function SearchableSelect({
  options = [],
  value,
  onChange,
  placeholder = 'Type to search...',
  labelKey = 'label',
  valueKey = 'value',
  disabled = false,
  error,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlightIndex, setHighlightIndex] = useState(-1)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const containerRef = useRef(null)

  // Find the selected option label
  const selectedOption = options.find((o) => {
    const v = typeof o === 'object' ? o[valueKey] : o
    return v === value
  })
  const selectedLabel = selectedOption
    ? typeof selectedOption === 'object'
      ? selectedOption[labelKey]
      : selectedOption
    : ''

  // Filter options based on query
  const filtered = options.filter((o) => {
    const label = typeof o === 'object' ? o[labelKey] : String(o)
    return label.toLowerCase().includes(query.toLowerCase())
  })

  // Reset highlight when filtered list changes
  useEffect(() => {
    setHighlightIndex(-1)
  }, [query])

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll('[data-index]')
      if (items[highlightIndex]) {
        items[highlightIndex].scrollIntoView({ block: 'nearest' })
      }
    }
  }, [highlightIndex])

  const handleInputChange = useCallback((e) => {
    setQuery(e.target.value)
    setOpen(true)
    if (!e.target.value) {
      onChange(null)
    }
  }, [onChange])

  const handleSelect = useCallback((option) => {
    const v = typeof option === 'object' ? option[valueKey] : option
    onChange(v)
    setOpen(false)
    setQuery('')
    inputRef.current?.blur()
  }, [onChange, valueKey])

  const handleKeyDown = useCallback(
    (e) => {
      if (!open) {
        if (e.key === 'ArrowDown' || e.key === 'Enter') {
          setOpen(true)
          e.preventDefault()
        }
        return
      }

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setHighlightIndex((prev) =>
            prev < filtered.length - 1 ? prev + 1 : 0
          )
          break
        case 'ArrowUp':
          e.preventDefault()
          setHighlightIndex((prev) =>
            prev > 0 ? prev - 1 : filtered.length - 1
          )
          break
        case 'Enter':
          e.preventDefault()
          if (highlightIndex >= 0 && filtered[highlightIndex]) {
            handleSelect(filtered[highlightIndex])
          }
          break
        case 'Escape':
          e.preventDefault()
          setOpen(false)
          setQuery('')
          inputRef.current?.blur()
          break
      }
    },
    [open, filtered, highlightIndex, handleSelect]
  )

  const handleFocus = useCallback(() => {
    if (!open) {
      setOpen(true)
    }
  }, [open])

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={open ? query : selectedLabel}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={placeholder}
          className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition ${
            error ? 'border-danger' : 'border-border'
          }`}
          style={{ backgroundColor: error ? 'var(--color-error-bg)' : 'var(--color-input-bg)', borderColor: error ? 'var(--color-error-border)' : undefined, color: error ? 'var(--color-error-text)' : undefined }}
          autoComplete="off"
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <svg
            className={`w-3.5 h-3.5 text-text-muted transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Dropdown */}
      {open && (
        <div
          ref={listRef}
          className="absolute z-50 mt-1 w-full border border-border rounded-lg shadow-lg max-h-56 overflow-y-auto"
          style={{ backgroundColor: 'var(--color-surface)' }}
        >
          {filtered.length === 0 ? (
            <div className="px-3 py-4 text-center text-sm text-text-muted">
              {query ? (
                <span>No matches for "<span className="font-medium">{query}</span>"</span>
              ) : (
                <span>No options available</span>
              )}
            </div>
          ) : (
            filtered.map((option, idx) => {
              const label = typeof option === 'object' ? option[labelKey] : String(option)
              const v = typeof option === 'object' ? option[valueKey] : option
              const isSelected = v === value
              const isHighlighted = idx === highlightIndex

              // Render any extra data the option carries
              const stock = option?.quantity_in_stock
              const price = option?.price

              return (
                <button
                  key={v}
                  data-index={idx}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    handleSelect(option)
                  }}
                  onMouseEnter={() => setHighlightIndex(idx)}
                  className={`w-full text-left px-3 py-2.5 text-sm transition flex items-center justify-between gap-2 ${
                    isHighlighted
                      ? 'bg-primary-light text-primary'
                      : isSelected
                        ? 'bg-primary-light/50 text-text'
                        : 'text-text hover:bg-secondary'
                  }`}
                >
                  <span className="truncate font-medium">{label}</span>
                  <span className="flex items-center gap-2 shrink-0">
                    {stock !== undefined && (
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                          stock < 10
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {stock} in stock
                      </span>
                    )}
                    {price !== undefined && (
                      <span className="text-[10px] text-text-muted font-mono">
                        ₹{Number(price).toLocaleString('en-IN')}
                      </span>
                    )}
                    {isSelected && (
                      <svg className="w-3.5 h-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </span>
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
