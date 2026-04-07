const NOTIFICATION_KEY = 'notifications'
const PREFS_KEY = 'notificationPreferences'
const CALENDAR_KEY = 'calendarEvents'
const USERS_KEY = 'registeredUsers'
const BROADCAST_EVENT = 'stepup-notifications-updated'

export const DEFAULT_NOTIFICATION_PREFERENCES = {
  newMaterialsFromTutors: true,
  newClassroomsFromTutors: true,
  sessionReminders: true,
  materialVerificationUpdates: true,
  joinRequestUpdates: true,
  materialUpdatesAndNewVersions: true,
}

const TYPE_TO_PREF = {
  material: 'newMaterialsFromTutors',
  classroom: 'newClassroomsFromTutors',
  session: 'sessionReminders',
  verified: 'materialVerificationUpdates',
  rejected: 'materialVerificationUpdates',
  join_request: 'joinRequestUpdates',
  join_approved: 'joinRequestUpdates',
  new_version: 'materialUpdatesAndNewVersions',
}

const TYPE_TO_ICON = {
  material: 'BookOpen',
  classroom: 'Users',
  session: 'Calendar',
  verified: 'CheckCircle',
  rejected: 'XCircle',
  join_request: 'UserPlus',
  join_approved: 'CheckCircle',
  new_version: 'RefreshCw',
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function emitNotificationUpdate() {
  try {
    window.dispatchEvent(new CustomEvent(BROADCAST_EVENT, { detail: { at: Date.now() } }))
  } catch {
    // ignore
  }
}

export function getNotificationUpdateEventName() {
  return BROADCAST_EVENT
}

export function getAllNotifications() {
  const list = readJSON(NOTIFICATION_KEY, [])
  return Array.isArray(list) ? list : []
}

export function getRegisteredUsersSafe() {
  const users = readJSON(USERS_KEY, [])
  return Array.isArray(users) ? users : []
}

export function getUserNotificationPreferences(userId) {
  if (!userId) return { ...DEFAULT_NOTIFICATION_PREFERENCES }
  const store = readJSON(PREFS_KEY, {})
  const scoped = store && typeof store === 'object' ? store[userId] : null
  if (!scoped || typeof scoped !== 'object') return { ...DEFAULT_NOTIFICATION_PREFERENCES }
  return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...scoped }
}

export function setUserNotificationPreferences(userId, patch) {
  if (!userId || !patch || typeof patch !== 'object') return false
  const store = readJSON(PREFS_KEY, {})
  const nextStore = store && typeof store === 'object' ? { ...store } : {}
  nextStore[userId] = {
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...(nextStore[userId] || {}),
    ...patch,
  }
  return writeJSON(PREFS_KEY, nextStore)
}

function shouldSendToUser(userId, type) {
  const prefKey = TYPE_TO_PREF[String(type || '').toLowerCase()]
  if (!prefKey) return true
  const prefs = getUserNotificationPreferences(userId)
  return prefs[prefKey] !== false
}

function createNotification(userId, title, message, type, link, icon) {
  return {
    id: `${Date.now()}_${Math.random()}`,
    userId: userId || 'all',
    title: title || 'Notification',
    message: message || '',
    type: (type || 'general').toLowerCase(),
    icon: icon || TYPE_TO_ICON[(type || '').toLowerCase()] || 'Bell',
    link: link || '',
    isRead: false,
    createdAt: new Date().toISOString(),
  }
}

export function addNotification(userId, title, message, type, link, icon) {
  const normalizedUserId = userId?.toString?.() || userId
  if (normalizedUserId && normalizedUserId !== 'all' && !shouldSendToUser(normalizedUserId, type)) {
    return null
  }

  const list = getAllNotifications()
  const nextItem = createNotification(normalizedUserId || 'all', title, message, type, link, icon)
  const saved = writeJSON(NOTIFICATION_KEY, [nextItem, ...list])
  if (saved) emitNotificationUpdate()
  return saved ? nextItem : null
}

export function addNotificationToUsers(userIds, title, message, type, link, icon) {
  const unique = [...new Set((Array.isArray(userIds) ? userIds : []).map((id) => id?.toString()).filter(Boolean))]
  const created = []
  unique.forEach((uid) => {
    const item = addNotification(uid, title, message, type, link, icon)
    if (item) created.push(item)
  })
  return created
}

export function addNotificationToAll(title, message, type, link, icon) {
  const users = getRegisteredUsersSafe()
  if (!users.length) {
    return addNotification('all', title, message, type, link, icon)
  }

  const created = []
  users.forEach((user) => {
    if (!user?.id) return
    const item = addNotification(user.id, title, message, type, link, icon)
    if (item) created.push(item)
  })
  return created
}

export function getNotificationsForUser(userId) {
  const uid = userId?.toString()
  if (!uid) return []
  const all = getAllNotifications()
  return all
    .filter((item) => item?.userId?.toString?.() === uid || item?.userId === 'all')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export function markNotificationRead(notificationId) {
  const all = getAllNotifications()
  const next = all.map((item) => (item.id?.toString() === notificationId?.toString() ? { ...item, isRead: true } : item))
  const saved = writeJSON(NOTIFICATION_KEY, next)
  if (saved) emitNotificationUpdate()
  return saved
}

export function markAllNotificationsRead(userId) {
  const uid = userId?.toString()
  if (!uid) return false
  const all = getAllNotifications()
  const next = all.map((item) => {
    const belongs = item?.userId?.toString?.() === uid || item?.userId === 'all'
    return belongs ? { ...item, isRead: true } : item
  })
  const saved = writeJSON(NOTIFICATION_KEY, next)
  if (saved) emitNotificationUpdate()
  return saved
}

export function dismissNotification(notificationId) {
  const all = getAllNotifications()
  const next = all.filter((item) => item.id?.toString() !== notificationId?.toString())
  const saved = writeJSON(NOTIFICATION_KEY, next)
  if (saved) emitNotificationUpdate()
  return saved
}

export function addCalendarEvent(userId, title, category, date, startTime = '09:00', endTime = '10:00', description = '', extra = {}) {
  const start = startTime || '09:00'
  const end = endTime || '10:00'
  const duration = Math.max(30, toMinutes(end) - toMinutes(start))
  const event = {
    id: `${Date.now()}_${Math.random()}`,
    userId: userId || 'all',
    title: title || 'Calendar Event',
    category: category || 'mySessions',
    date: date || toDateKey(new Date()),
    startTime: start,
    endTime: end,
    duration,
    description: description || '',
    status: 'upcoming',
    createdAt: new Date().toISOString(),
    ...extra,
  }

  const list = readJSON(CALENDAR_KEY, [])
  const safeList = Array.isArray(list) ? list : []
  writeJSON(CALENDAR_KEY, [event, ...safeList])
  return event
}

export function addCalendarEventForUsers(userIds, title, category, date, startTime, endTime, description, extra = {}) {
  const unique = [...new Set((Array.isArray(userIds) ? userIds : []).map((id) => id?.toString()).filter(Boolean))]
  return unique.map((uid) => addCalendarEvent(uid, title, category, date, startTime, endTime, description, extra))
}

export function toDateKey(date) {
  const d = date instanceof Date ? date : new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function toMinutes(time) {
  const raw = String(time || '').trim()
  const m12 = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (m12) {
    const h = Number(m12[1])
    const m = Number(m12[2])
    const period = m12[3].toUpperCase()
    const hour24 = (h % 12) + (period === 'PM' ? 12 : 0)
    return hour24 * 60 + m
  }

  const m24 = raw.match(/^(\d{1,2}):(\d{2})$/)
  if (m24) return Number(m24[1]) * 60 + Number(m24[2])

  return 0
}

export function getTimeAgo(dateValue) {
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return '-'
  const diffMs = Date.now() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'} ago`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} hour${diffHour === 1 ? '' : 's'} ago`
  if (diffHour < 48) return 'Yesterday'
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 7) return `${diffDay} days ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
