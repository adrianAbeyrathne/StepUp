import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle,
  DollarSign,
  RefreshCw,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'
import { showToast } from '../ui/Toast'
import {
  getNotificationUpdateEventName,
  getTimeAgo,
} from '../../utils/notificationHelper'
import { respondToInvitation } from '../../utils/classroomCollaboration'

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'session', label: 'Sessions' },
  { key: 'material', label: 'Materials' },
  { key: 'classroom', label: 'Classrooms' },
]

function readArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeArray(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.isArray(value) ? value : []))
  } catch {
    // ignore
  }
}

function getIconConfig(type) {
  switch (String(type || '').toLowerCase()) {
    case 'material':
      return { icon: BookOpen, className: 'text-green-500' }
    case 'session':
      return { icon: Calendar, className: 'text-purple-500' }
    case 'classroom':
      return { icon: Users, className: 'text-blue-500' }
    case 'classroom_invite':
      return { icon: UserPlus, className: 'text-blue-500' }
    case 'join_request':
      return { icon: UserPlus, className: 'text-blue-500' }
    case 'join_approved':
      return { icon: CheckCircle, className: 'text-green-500' }
    case 'join_rejected':
      return { icon: XCircle, className: 'text-red-500' }
    case 'verified':
      return { icon: CheckCircle, className: 'text-green-500' }
    case 'rejected':
      return { icon: XCircle, className: 'text-red-500' }
    case 'new_version':
      return { icon: RefreshCw, className: 'text-blue-500' }
    case 'payment':
      return { icon: DollarSign, className: 'text-emerald-500' }
    default:
      return { icon: Bell, className: 'text-gray-500' }
  }
}

function mapTypeToCategory(type) {
  const t = String(type || '').toLowerCase()
  if (t === 'session') return 'session'
  if (t === 'material' || t === 'verified' || t === 'rejected' || t === 'new_version') return 'material'
  if (t === 'classroom' || t === 'join_request' || t === 'join_approved' || t === 'join_rejected' || t === 'classroom_invite' || t === 'payment') return 'classroom'
  return 'all'
}

function getInvitationByNotification(notification) {
  const invitationId = notification?.invitationId
  if (!invitationId) return null
  const invitations = readArray('classroomInvitations')
  return invitations.find((inv) => inv?.id?.toString() === invitationId?.toString()) || null
}

function patchNotification(notificationId, patch) {
  const notifications = readArray('notifications')
  const next = notifications.map((item) => {
    if (item?.id?.toString() !== notificationId?.toString()) return item
    return { ...item, ...patch }
  })
  writeArray('notifications', next)
}

function getLocalUserNotifications(userId) {
  const uid = userId?.toString()
  if (!uid) return []
  return readArray('notifications')
    .filter((item) => item?.userId?.toString?.() === uid || item?.userId === 'all')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

async function fetchBackendNotifications() {
  const token = localStorage.getItem('authToken')
  if (!token) return null

  try {
    const response = await fetch('/api/notifications?limit=100', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    const payload = await response.json().catch(() => ({}))
    const rows = payload?.data?.notifications
    if (!response.ok || !Array.isArray(rows)) return null

    return rows.map((item) => ({
      id: item?._id || item?.id,
      title: item?.title || 'Notification',
      message: item?.message || '',
      type: item?.type || 'system',
      isRead: Boolean(item?.isRead),
      createdAt: item?.createdAt || new Date().toISOString(),
      link: item?.link || '',
      source: 'api',
    }))
  } catch {
    return null
  }
}

async function markBackendNotificationRead(notificationId) {
  const token = localStorage.getItem('authToken')
  if (!token || !notificationId) return false

  try {
    const response = await fetch(`/api/notifications/${notificationId}/read`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    return response.ok
  } catch {
    return false
  }
}

function markLocalNotificationRead(notificationId) {
  const notifications = readArray('notifications')
  const next = notifications.map((item) => {
    if (item?.id?.toString() !== notificationId?.toString()) return item
    return { ...item, isRead: true }
  })
  writeArray('notifications', next)
}

async function markAllBackendNotificationsRead() {
  const token = localStorage.getItem('authToken')
  if (!token) return false

  try {
    const response = await fetch('/api/notifications/read-all', {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    return response.ok
  } catch {
    return false
  }
}

function emitNotificationUpdate() {
  try {
    const eventName = getNotificationUpdateEventName()
    window.dispatchEvent(new CustomEvent(eventName, { detail: { at: Date.now() } }))
  } catch {
    // ignore event dispatch failures
  }
}

export function NotificationsPanel({ isOpen, onClose, currentUser, refreshTick = 0 }) {
  const navigate = useNavigate()
  const [activeFilter, setActiveFilter] = useState('all')
  const [visibleCount, setVisibleCount] = useState(10)
  const [refreshIndex, setRefreshIndex] = useState(0)
  const [notifications, setNotifications] = useState([])

  const loadNotifications = useCallback(async () => {
    const userId = currentUser?.id
    if (!userId) {
      setNotifications([])
      return
    }

    const fromApi = await fetchBackendNotifications()
    const localNotifications = getLocalUserNotifications(userId)

    if (Array.isArray(fromApi)) {
      const mergedMap = new Map()
      ;[...localNotifications, ...fromApi].forEach((item) => {
        if (!item?.id) return
        mergedMap.set(item.id.toString(), item)
      })

      const merged = Array.from(mergedMap.values())
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      setNotifications(merged)
      return
    }

    const localAll = readArray('notifications')
    const localUserRows = localAll
      .filter((item) => item?.userId?.toString?.() === userId?.toString?.() || item?.userId === 'all')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    setNotifications(localUserRows)
  }, [currentUser?.id])

  useEffect(() => {
    if (!isOpen) return
    setActiveFilter('all')
    setVisibleCount(10)
  }, [isOpen])

  useEffect(() => {
    const onChange = () => setRefreshIndex((prev) => prev + 1)
    window.addEventListener('storage', onChange)
    window.addEventListener('focus', onChange)
    return () => {
      window.removeEventListener('storage', onChange)
      window.removeEventListener('focus', onChange)
    }
  }, [])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications, refreshTick, refreshIndex, isOpen])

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

  const handleMarkOne = async (notification) => {
    markLocalNotificationRead(notification.id)

    if (notification.source === 'api') {
      await markBackendNotificationRead(notification.id)
    }

    setNotifications((prev) => prev.map((item) => (
      item.id?.toString() === notification.id?.toString()
        ? { ...item, isRead: true }
        : item
    )))
    emitNotificationUpdate()

    if (notification.type === 'session') {
      navigate('/sessions')
      onClose?.(true)
      return
    }
    if (notification.link) {
      navigate(notification.link)
      onClose?.(true)
    } else {
      onClose?.(false)
    }
  }

  const handleMarkAll = async () => {
    await markAllBackendNotificationsRead()

    const uid = currentUser?.id?.toString()
    if (uid) {
      const local = readArray('notifications')
      const nextLocal = local.map((item) => {
        if (item?.userId?.toString?.() !== uid && item?.userId !== 'all') return item
        return { ...item, isRead: true }
      })
      writeArray('notifications', nextLocal)
    }

    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })))
    emitNotificationUpdate()
    showToast('All notifications marked as read', 'success')
    setRefreshIndex((prev) => prev + 1)
    onClose?.(false)
  }

  const handleDismiss = async (notificationId) => {
    const target = notifications.find((item) => item?.id?.toString() === notificationId?.toString())
    const local = readArray('notifications')
    const nextLocal = local.filter((item) => item?.id?.toString() !== notificationId?.toString())
    writeArray('notifications', nextLocal)

    if (target?.source === 'api') {
      await markBackendNotificationRead(notificationId)
    }

    setNotifications((prev) => prev.filter((item) => item?.id?.toString() !== notificationId?.toString()))
    emitNotificationUpdate()
    setRefreshIndex((prev) => prev + 1)
    onClose?.(false)
  }

  const handleInviteResponse = (notification, decision) => {
    const invitation = getInvitationByNotification(notification)
    if (!invitation) {
      showToast('Invitation could not be found.', 'error')
      return
    }

    const response = respondToInvitation({
      classroom: { id: invitation.classroomId },
      user: currentUser,
      decision,
      invitationId: invitation.id,
    })

    if (!response.ok) {
      showToast('Unable to update invitation response.', 'error')
      return
    }

    patchNotification(notification.id, {
      isRead: true,
      inviteResponseStatus: decision === 'accept' ? 'accepted' : 'declined',
      respondedAt: new Date().toISOString(),
    })
    emitNotificationUpdate()

    showToast(
      decision === 'accept'
        ? `You joined ${invitation.classroomName}! Added to your calendar.`
        : 'Invitation declined.',
      decision === 'accept' ? 'success' : 'info',
    )

    setRefreshIndex((prev) => prev + 1)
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
                    const invitation = notification.type === 'classroom_invite'
                      ? getInvitationByNotification(notification)
                      : null
                    const inviteStatus = notification.inviteResponseStatus || invitation?.status || null
                    const showInviteActions = notification.type === 'classroom_invite' && inviteStatus === 'pending'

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

                          <div className="min-w-0 flex-1">
                            <button type="button" className="w-full text-left" onClick={() => handleMarkOne(notification)}>
                              <p className="text-sm font-semibold text-gray-900 dark:text-white">{notification.title || 'Notification'}</p>
                              <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">
                                {notification.type === 'session'
                                  ? 'New session added to your calendar'
                                  : notification.message || ''}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{getTimeAgo(notification.createdAt)}</p>
                            </button>

                            {showInviteActions && (
                              <div className="grid grid-cols-2 gap-2 mt-3">
                                <Button
                                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                                  size="sm"
                                  onClick={() => handleInviteResponse(notification, 'accept')}
                                  leftIcon={<Check className="h-3.5 w-3.5" />}
                                >
                                  Accept
                                </Button>
                                <Button
                                  className="w-full border border-red-300 text-red-600 hover:bg-red-50 dark:border-red-700 dark:text-red-300"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleInviteResponse(notification, 'reject')}
                                  leftIcon={<X className="h-3.5 w-3.5" />}
                                >
                                  Decline
                                </Button>
                              </div>
                            )}

                            {notification.type === 'classroom_invite' && inviteStatus && inviteStatus !== 'pending' && (
                              <span className={`inline-flex mt-3 px-2 py-0.5 rounded-full text-xs ${inviteStatus === 'accepted' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'}`}>
                                {inviteStatus === 'accepted' ? 'Accepted' : 'Declined'}
                              </span>
                            )}
                          </div>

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
