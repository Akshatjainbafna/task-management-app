import { createContext, useCallback, useContext, useMemo, useState } from 'react'

export type ToastType = 'success' | 'error' | 'info' | 'loading'

export interface ToastItem {
  id: string
  message: string
  type: ToastType
  createdAt: number
}

interface ToastContextValue {
  toasts: ToastItem[]
  show: (message: string, type?: ToastType) => string
  success: (message: string) => string
  error: (message: string) => string
  info: (message: string) => string
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const TOAST_TTL_MS = 5000
const MAX_TOASTS = 3

function generateId() {
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback((message: string, type: ToastType = 'info'): string => {
    const id = generateId()
    const item: ToastItem = { id, message, type, createdAt: Date.now() }
    setToasts((prev) => {
      const next = [item, ...prev].slice(0, MAX_TOASTS)
      return next
    })
    if (type !== 'loading') {
      setTimeout(() => dismiss(id), TOAST_TTL_MS)
    }
    return id
  }, [dismiss])

  const show = useCallback((message: string, type?: ToastType) => addToast(message, type ?? 'info'), [addToast])
  const success = useCallback((message: string) => addToast(message, 'success'), [addToast])
  const error = useCallback((message: string) => addToast(message, 'error'), [addToast])
  const info = useCallback((message: string) => addToast(message, 'info'), [addToast])

  const value = useMemo(
    () => ({ toasts, show, success, error, info, dismiss }),
    [toasts, show, success, error, info, dismiss]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  )
}

function ToastContainer() {
  const ctx = useContext(ToastContext)
  if (!ctx) return null
  const { toasts, dismiss } = ctx
  if (toasts.length === 0) return null
  return (
    <div className="toast-container" role="region" aria-label="Notifications">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast toast-${t.type}`}
          role="alert"
          data-toast-id={t.id}
        >
          <span className="toast-icon">
            {t.type === 'error' && '✕'}
            {t.type === 'success' && '✓'}
            {t.type === 'info' && 'ℹ'}
            {t.type === 'loading' && '⋯'}
          </span>
          <span className="toast-message">{t.message}</span>
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss"
            onClick={() => dismiss(t.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return ctx
}
