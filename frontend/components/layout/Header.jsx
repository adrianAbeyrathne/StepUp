import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Menu, Search, Sun, Moon, Bell, LogOut } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '../ui/Avatar'
import { showToast } from '../ui/Toast'
import { getNotificationUpdateEventName } from '../../utils/notificationHelper'

function readArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function fetchBackendUnreadCount() {
  const token = localStorage.getItem('authToken')
  if (!token) return null

  try {
    const response = await fetch('/api/notifications?unread=true&limit=1', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok) return null

    const count = Number(payload?.data?.unreadCount)
    return Number.isFinite(count) ? count : null
  } catch {
    return null
  }
}

export function Header({ toggleSidebar, title, onOpenNotifications }) {
  const { theme, toggleTheme } = useTheme()
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const [notificationTick, setNotificationTick] = useState(0)
  const [shakeBell, setShakeBell] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const previousUnreadRef = useRef(0)
  const eventName = getNotificationUpdateEventName()

  useEffect(() => {
    let cancelled = false

    const loadUnreadCount = async () => {
      const uid = currentUser?.id?.toString()
      if (!uid) {
        if (!cancelled) setUnreadCount(0)
        return
      }

      const apiUnread = await fetchBackendUnreadCount()
      const localUnread = readArray('notifications').filter((item) => (
        item?.userId?.toString?.() === uid &&
        !item?.isRead
      )).length

      const total = (apiUnread ?? 0) + localUnread
      if (!cancelled) setUnreadCount(total)
    }

    loadUnreadCount()
    return () => {
      cancelled = true
    }
  }, [currentUser?.id, notificationTick])

  useEffect(() => {
    const onAnyNotificationUpdate = () => setNotificationTick((prev) => prev + 1)
    const onStorage = (event) => {
      if (event.key === 'notifications') onAnyNotificationUpdate()
    }

    window.addEventListener(eventName, onAnyNotificationUpdate)
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', onAnyNotificationUpdate)
    return () => {
      window.removeEventListener(eventName, onAnyNotificationUpdate)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', onAnyNotificationUpdate)
    }
  }, [eventName])

  useEffect(() => {
    const prev = previousUnreadRef.current
    if (unreadCount > prev) {
      setShakeBell(true)
      const timer = setTimeout(() => setShakeBell(false), 900)
      previousUnreadRef.current = unreadCount
      return () => clearTimeout(timer)
    }
    previousUnreadRef.current = unreadCount
  }, [unreadCount])

  const handleLogout = () => {
    logout()
    showToast('You have been logged out successfully.', 'success')
    navigate('/login')
  }

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'student':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'tutor':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'admin':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    }
  }

  const getRoleLabel = (role) => {
    return role.charAt(0).toUpperCase() + role.slice(1)
  }

  return (
    <header className="h-16 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-4 md:px-6 sticky top-0 z-20">
      <div className="flex items-center">
        <button
          onClick={toggleSidebar}
          className="mr-4 p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 md:hidden"
        >
          <Menu className="h-6 w-6" />
        </button>
        <h1 className="text-xl font-bold text-gray-900 dark:text-white font-display hidden sm:block">
          {title || 'StepUp'}
        </h1>
      </div>

      <div className="flex items-center space-x-2 md:space-x-4">
        {/* Global Search */}
        <div className="hidden md:flex relative">
          <input
            type="text"
            placeholder="Search..."
            className="w-64 pl-10 pr-4 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border-none focus:ring-2 focus:ring-primary-500 text-sm"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
        </div>

        <motion.button
          animate={
            shakeBell
              ? { rotate: [0, -14, 14, -10, 10, 0] }
              : { rotate: 0 }
          }
          transition={{ duration: 0.6 }}
          onClick={() => onOpenNotifications?.()}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 relative"
          title="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center ring-2 ring-white dark:ring-gray-900">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </motion.button>

        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {theme === 'light' ? (
            <Moon className="h-5 w-5" />
          ) : (
            <Sun className="h-5 w-5" />
          )}
        </button>

        {currentUser && (
          <div className="flex items-center border-l border-gray-200 dark:border-gray-800 pl-4 gap-3">
            <div className="hidden md:flex flex-col items-end">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  Welcome, {currentUser.fullName}!
                </span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getRoleBadgeColor(currentUser.role)}`}>
                {getRoleLabel(currentUser.role)}
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <Avatar name={currentUser.fullName} src={currentUser.avatar} size="sm" />
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-gray-500 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 transition-colors"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
