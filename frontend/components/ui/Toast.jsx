import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, AlertCircle, X } from 'lucide-react'

/**
 * Toast Notification Context and Hook
 * Global toast notifications for success, error, and info messages
 */

let toastId = 0
const toastCallbacks = new Set()

export function showToast(message, type = 'success', duration = 4000) {
  const id = toastId++
  const toast = { id, message, type, duration }
  
  toastCallbacks.forEach(callback => callback(toast))
  
  if (duration > 0) {
    setTimeout(() => {
      toastCallbacks.forEach(callback => callback({ id, remove: true }))
    }, duration)
  }
  
  return id
}

export function useToast() {
  const [toasts, setToasts] = useState([])

  const subscribe = useCallback((toast) => {
    if (toast.remove) {
      setToasts(prev => prev.filter(t => t.id !== toast.id))
    } else {
      setToasts(prev => [...prev, toast])
    }
  }, [])

  // Subscribe to global toast events
  if (typeof window !== 'undefined') {
    if (!window._toastSubscribed) {
      window._toastSubscribed = true
      toastCallbacks.add(subscribe)
    }
  }

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  return { toasts, removeToast }
}

export function ToastContainer() {
  const { toasts, removeToast } = useToast()

  return (
    <div className="fixed bottom-4 right-4 z-50 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, x: 100 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, y: 20, x: 100 }}
            transition={{ type: 'spring', stiffness: 100, damping: 15 }}
            className="mb-3 pointer-events-auto"
          >
            <Toast
              message={toast.message}
              type={toast.type}
              onClose={() => removeToast(toast.id)}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

function Toast({ message, type = 'success', onClose }) {
  const baseClasses =
    'flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border backdrop-blur-sm'

  const typeClasses = {
    success:
      'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200',
    error:
      'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200',
    info: 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200',
  }

  const icons = {
    success: <CheckCircle className="h-5 w-5 flex-shrink-0" />,
    error: <AlertCircle className="h-5 w-5 flex-shrink-0" />,
    info: <AlertCircle className="h-5 w-5 flex-shrink-0" />,
  }

  return (
    <div className={`${baseClasses} ${typeClasses[type] || typeClasses.success}`}>
      {icons[type]}
      <div className="flex-1">
        <p className="text-sm font-medium">{message}</p>
      </div>
      <button
        onClick={onClose}
        className="flex-shrink-0 ml-4 text-current hover:opacity-70 transition-opacity"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
