import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell,
  BookOpen,
  Calendar,
  CheckCircle,
  RefreshCw,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'
import { showToast } from '../ui/Toast'
import {
  dismissNotification,
  getNotificationsForUser,
  getTimeAgo,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../utils/notificationHelper'

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'session', label: 'Sessions' },
  { key: 'material', label: 'Materials' },
  { key: 'classroom', label: 'Classrooms' },
]

function getIconConfig(type) {
  switch (String(type || '').toLowerCase()) {
    case 'material':
      return { icon: BookOpen, className: 'text-green-500' }
    case 'session':
      return { icon: Calendar, className: 'text-purple-500' }
    case 'classroom':
      return { icon: Users, className: 'text-blue-500' }
    case 'join_request':
      return { icon: UserPlus, className: 'text-blue-500' }
    case 'join_approved':
      return { icon: CheckCircle, className: 'text-green-500' }
    case 'verified':
      return { icon: CheckCircle, className: 'text-green-500' }
    case 'rejected':
      return { icon: XCircle, className: 'text-red-500' }
    case 'new_version':
      return { icon: RefreshCw, className: 'text-blue-500' }
    default:
      return { icon: Bell, className: 'text-gray-500' }
  }
}

function mapTypeToCategory(type) {
  const t = String(type || '').toLowerCase()
  if (t === 'session') return 'session'
  if (t === 'material' || t === 'verified' || t === 'rejected' || t === 'new_version') return 'material'
  if (t === 'classroom' || t === 'join_request' || t === 'join_approved') return 'classroom'
  return 'all'
}

export function NotificationsPanel({ isOpen, onClose, currentUser, refreshTick = 0 }) {
  const navigate = useNavigate()
  const [activeFilter, setActiveFilter] = useState('all')
  const [visibleCount, setVisibleCount] = useState(10)

  useEffect(() => {
    if (!isOpen) return
    setActiveFilter('all')
    setVisibleCount(10)
  }, [isOpen])

  const notifications = useMemo(() => {
    if (!currentUser?.id) return []
    return getNotificationsForUser(currentUser.id)
  }, [currentUser?.id, refreshTick, isOpen])

  const unreadCount = notifications.filter((item) => !item.isRead).length

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      if (activeFilter === 'all') return true
      if (activeFilter === 'unread') return !item.isRead
      return mapTypeToCategory(item.type) === activeFilter
    })
  }, [notifications, activeFilter])

  const visibleNotifications = filtered.slice(0, visibleCount)
  const hasMore = filtered.length > visibleCount

  const handleMarkOne = (notification) => {
    markNotificationRead(notification.id)
    if (notification.link) {
      navigate(notification.link)
      onClose?.(true)
    } else {
      onClose?.(false)
    }
  }

  const handleMarkAll = () => {
    markAllNotificationsRead(currentUser?.id)
    showToast('All notifications marked as read', 'success')
    onClose?.(false)
  }

  const handleDismiss = (notificationId) => {
    dismissNotification(notificationId)
    onClose?.(false)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onClose?.(true)}
            className="fixed inset-0 bg-black/25 backdrop-blur-sm z-40"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 24, stiffness: 220 }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 shadow-2xl"
          >
            <div className="h-full flex flex-col">
              <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Notifications</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{unreadCount} unread</p>
                </div>
                <button onClick={() => onClose?.(true)} className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-4 border-b border-gray-200 dark:border-gray-800 space-y-3">
                <Button variant="secondary" className="w-full" onClick={handleMarkAll}>
                  Mark All as Read
                </Button>

                <div className="flex gap-2 flex-wrap">
                  {FILTER_TABS.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => {
                        setActiveFilter(tab.key)
                        setVisibleCount(10)
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs border ${activeFilter === tab.key ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'}`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {visibleNotifications.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Bell className="h-12 w-12 mb-3 opacity-40" />
                    <p className="font-medium">You're all caught up!</p>
                    <p className="text-sm">No new notifications</p>
                  </div>
                ) : (
                  visibleNotifications.map((notification) => {
                    const iconInfo = getIconConfig(notification.type)
                    const Icon = iconInfo.icon
                    return (
                      <motion.div
                        key={notification.id}
                        drag="x"
                        dragConstraints={{ left: 0, right: 120 }}
                        onDragEnd={(_, info) => {
                          if (info.offset.x > 90) handleDismiss(notification.id)
                        }}
                        className={`w-full text-left p-3 rounded-lg border transition-colors ${notification.isRead ? 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800' : 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 border-l-4 border-l-blue-500'}`}
                      >
                        <div className="flex gap-3">
                          <div className="mt-0.5">
                            <Icon className={`h-5 w-5 ${iconInfo.className}`} />
                          </div>

                          <button type="button" className="min-w-0 flex-1 text-left" onClick={() => handleMarkOne(notification)}>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">{notification.title || 'Notification'}</p>
                            <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">{notification.message || ''}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{getTimeAgo(notification.createdAt)}</p>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDismiss(notification.id)}
                            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </motion.div>
                    )
                  })
                )}

                {hasMore && (
                  <Button variant="secondary" className="w-full" onClick={() => setVisibleCount((prev) => prev + 10)}>
                    Load More
                  </Button>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
