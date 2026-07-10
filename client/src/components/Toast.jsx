import { useState, useEffect } from 'react'

export default function Toast({ message, type = 'success', onClose }) {
  const [visible, setVisible] = useState(false)
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true))
    const timer = setTimeout(() => {
      setExiting(true)
      setTimeout(onClose, 300)
    }, 3500)
    return () => clearTimeout(timer)
  }, [onClose])

  const icons = {
    success: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    error: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
      </svg>
    ),
  }

  const styles = {
    success: {
      background: 'var(--color-success-bg)',
      borderColor: 'var(--color-success-border)',
      color: 'var(--color-success-text)',
    },
    error: {
      background: 'var(--color-error-bg)',
      borderColor: 'var(--color-error-border)',
      color: 'var(--color-error-text)',
    },
  }

  return (
    <div
      className="fixed top-4 right-4 z-[100] flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg transition-all duration-300 cursor-pointer"
      style={{
        ...styles[type],
        transform: visible && !exiting ? 'translateX(0)' : 'translateX(1rem)',
        opacity: visible && !exiting ? 1 : 0,
      }}
      onClick={() => {
        setExiting(true)
        setTimeout(onClose, 300)
      }}
    >
      <span className="shrink-0">{icons[type]}</span>
      <span className="text-sm font-medium">{message}</span>
      <button
        onClick={(e) => {
          e.stopPropagation()
          setExiting(true)
          setTimeout(onClose, 300)
        }}
        className="ml-2 p-0.5 rounded hover:bg-black/10 transition"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
