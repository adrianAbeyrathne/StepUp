import { mockMaterials } from '../data/mockData'
import {
  addNotification as addSmartNotification,
  getAllNotifications as getSmartNotifications,
  getNotificationsForUser as getSmartNotificationsForUser,
  markAllNotificationsRead as markAllSmartNotificationsRead,
  markNotificationRead as markSmartNotificationRead,
} from './notificationHelper'

const STORAGE_KEYS = {
  uploadedMaterials: 'uploadedMaterials',
  materialOverrides: 'materialOverrides',
  reportedMaterials: 'reportedMaterials',
  notifications: 'notifications',
  registeredUsers: 'registeredUsers',
  currentUser: 'currentUser',
}

export const MATERIAL_STATUSES = ['Pending Verification', 'Verified', 'Rejected', 'Under Review', 'Flagged']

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
  localStorage.setItem(key, JSON.stringify(value))
}

export function normalizeStatus(status) {
  const raw = (status || '').toString().trim().toLowerCase()
  if (raw === 'verified') return 'Verified'
  if (raw === 'rejected') return 'Rejected'
  if (raw === 'under review' || raw === 'under-review') return 'Under Review'
  if (raw === 'flagged') return 'Flagged'
  return 'Pending Verification'
}

export function getUploadedMaterials() {
  const list = readJSON(STORAGE_KEYS.uploadedMaterials, [])
  return Array.isArray(list) ? list : []
}

export function setUploadedMaterials(list) {
  writeJSON(STORAGE_KEYS.uploadedMaterials, Array.isArray(list) ? list : [])
}

export function getMaterialOverrides() {
  const overrides = readJSON(STORAGE_KEYS.materialOverrides, {})
  return overrides && typeof overrides === 'object' ? overrides : {}
}

export function setMaterialOverrides(overrides) {
  writeJSON(STORAGE_KEYS.materialOverrides, overrides && typeof overrides === 'object' ? overrides : {})
}

function applyMaterialOverride(material, override) {
  if (!override || typeof override !== 'object') return material
  return {
    ...material,
    ...override,
    status: normalizeStatus(override.status || material.status),
  }
}

export function getCombinedMaterials({ includeHidden = false, includeRemoved = false } = {}) {
  const uploaded = getUploadedMaterials()
  const overrides = getMaterialOverrides()
  const sourceList = [...uploaded, ...mockMaterials]
  const dedupe = new Map()

  sourceList.forEach((material) => {
    if (!material || !material.id) return
    const id = material.id.toString()
    if (!dedupe.has(id) || uploaded.some((u) => u?.id?.toString() === id)) {
      dedupe.set(id, material)
    }
  })

  return Array.from(dedupe.values())
    .map((material) => {
      const id = material.id.toString()
      const override = overrides[id]
      return applyMaterialOverride(material, override)
    })
    .filter((material) => includeRemoved || !material.isRemoved)
    .filter((material) => includeHidden || !material.isHidden)
}

export function getMaterialById(materialId, options = {}) {
  const id = materialId?.toString()
  if (!id) return null
  return getCombinedMaterials(options).find((material) => material?.id?.toString() === id) || null
}

export function getRegisteredUsers() {
  const users = readJSON(STORAGE_KEYS.registeredUsers, [])
  return Array.isArray(users) ? users : []
}

export function setRegisteredUsers(users) {
  writeJSON(STORAGE_KEYS.registeredUsers, Array.isArray(users) ? users : [])
}

export function getCurrentUser() {
  return readJSON(STORAGE_KEYS.currentUser, null)
}

export function getUserDisplayName(userLike) {
  if (!userLike) return 'Unknown User'
  if (typeof userLike === 'string') return userLike
  return userLike.fullName || userLike.name || userLike.email || 'Unknown User'
}

export function ensureUserDefaults() {
  const users = getRegisteredUsers()
  if (!users.length) return
  let changed = false
  const normalized = users.map((user) => {
    const next = { ...user }
    if (typeof next.trustScore !== 'number') {
      next.trustScore = 100
      changed = true
    }
    return next
  })
  if (changed) setRegisteredUsers(normalized)
}

export function setMaterialStatus(materialId, status, patch = {}) {
  const id = materialId?.toString()
  if (!id) return null

  const normalizedStatus = normalizeStatus(status)
  const uploaded = getUploadedMaterials()
  const uploadedIndex = uploaded.findIndex((material) => material?.id?.toString() === id)

  if (uploadedIndex >= 0) {
    const updatedMaterial = {
      ...uploaded[uploadedIndex],
      ...patch,
      status: normalizedStatus,
      isFlagged: normalizedStatus === 'Flagged',
      isHidden: patch.isHidden ?? uploaded[uploadedIndex].isHidden ?? false,
    }
    const next = [...uploaded]
    next[uploadedIndex] = updatedMaterial
    setUploadedMaterials(next)
    return updatedMaterial
  }

  const overrides = getMaterialOverrides()
  const nextOverride = {
    ...(overrides[id] || {}),
    ...patch,
    status: normalizedStatus,
    isFlagged: normalizedStatus === 'Flagged',
  }
  overrides[id] = nextOverride
  setMaterialOverrides(overrides)
  return getMaterialById(id, { includeHidden: true, includeRemoved: true })
}

export function setMaterialHidden(materialId, hidden) {
  return setMaterialStatus(materialId, getMaterialById(materialId)?.status || 'Pending Verification', {
    isHidden: !!hidden,
  })
}

export function markMaterialRemoved(materialId) {
  const id = materialId?.toString()
  if (!id) return

  const uploaded = getUploadedMaterials()
  const nextUploaded = uploaded.filter((material) => material?.id?.toString() !== id)
  if (nextUploaded.length !== uploaded.length) {
    setUploadedMaterials(nextUploaded)
    return
  }

  const overrides = getMaterialOverrides()
  overrides[id] = {
    ...(overrides[id] || {}),
    isRemoved: true,
  }
  setMaterialOverrides(overrides)
}

export function decrementUploaderTrust(material, amount = 10) {
  if (!material) return
  const uploaderName = getUserDisplayName(material.uploadedBy || material.scheduledBy || material.uploader)
  const uploaderId = material?.uploaderId || material?.uploadedById
  const users = getRegisteredUsers()
  if (!users.length) return

  const idx = users.findIndex((user) => {
    if (uploaderId && user?.id?.toString() === uploaderId?.toString()) return true
    return getUserDisplayName(user).toLowerCase() === uploaderName.toLowerCase()
  })
  if (idx < 0) return

  const next = [...users]
  const current = Number(next[idx].trustScore) || 0
  next[idx] = { ...next[idx], trustScore: Math.max(0, current - amount) }
  setRegisteredUsers(next)

  const currentUser = getCurrentUser()
  if (currentUser?.id && currentUser.id === next[idx].id) {
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(next[idx]))
  }
}

export function getReports() {
  const reports = readJSON(STORAGE_KEYS.reportedMaterials, [])
  if (!Array.isArray(reports)) return []
  return reports
    .map((item) => {
      if (item && typeof item === 'object') return item
      if (typeof item === 'string' || typeof item === 'number') {
        return {
          id: `${item}-legacy`,
          materialId: item.toString(),
          materialTitle: `Material ${item}`,
          reason: 'Legacy report',
          reportedBy: 'Unknown User',
          status: 'pending',
          createdAt: new Date().toISOString(),
        }
      }
      return null
    })
    .filter(Boolean)
}

export function setReports(reports) {
  writeJSON(STORAGE_KEYS.reportedMaterials, Array.isArray(reports) ? reports : [])
}

export function addReport(report) {
  const reports = getReports()
  const next = [
    {
      id: Date.now().toString(),
      status: 'pending',
      createdAt: new Date().toISOString(),
      ...report,
    },
    ...reports,
  ]
  setReports(next)
  try {
    const activity = JSON.parse(localStorage.getItem('platformActivityLog') || '[]')
    const log = Array.isArray(activity) ? activity : []
    log.unshift({
      id: `act_${Date.now()}`,
      message: `Content reported: ${report.materialTitle || 'Unknown material'}`,
      at: new Date().toISOString(),
    })
    localStorage.setItem('platformActivityLog', JSON.stringify(log.slice(0, 100)))
  } catch {
    // ignore
  }
  return next[0]
}

export function resolveReport(reportId, resolution) {
  const reports = getReports()
  const next = reports.map((report) =>
    report.id?.toString() === reportId?.toString()
      ? { ...report, status: 'resolved', resolution, resolvedAt: new Date().toISOString() }
      : report,
  )
  setReports(next)
}

export function getNotifications() {
  return getSmartNotifications()
}

export function setNotifications(notifications) {
  writeJSON(STORAGE_KEYS.notifications, Array.isArray(notifications) ? notifications : [])
}

export function addNotification(notification) {
  if (notification?.roleTarget) {
    const users = getRegisteredUsers().filter((user) => (user?.role || '').toLowerCase() === String(notification.roleTarget).toLowerCase())
    users.forEach((user) => {
      addSmartNotification(
        user.id?.toString(),
        notification?.title || 'Notification',
        notification?.message || '',
        notification?.type || 'general',
        notification?.link || '',
        notification?.icon,
      )
    })
    return null
  }

  return addSmartNotification(
    notification?.userId || notification?.roleTarget || 'all',
    notification?.title || 'Notification',
    notification?.message || '',
    notification?.type || 'general',
    notification?.link || '',
    notification?.icon,
  )
}

export function addNotificationForUser(userId, payload) {
  if (!userId) return
  addSmartNotification(
    userId.toString(),
    payload?.title || 'Notification',
    payload?.message || '',
    payload?.type || 'general',
    payload?.link || '',
    payload?.icon,
  )
}

export function addNotificationForUploader(material, payload) {
  const users = getRegisteredUsers()
  const uploaderName = getUserDisplayName(material?.uploadedBy)
  const user = users.find((candidate) => getUserDisplayName(candidate).toLowerCase() === uploaderName.toLowerCase())
  if (!user?.id) return
  addNotificationForUser(user.id, payload)
}

export function addAdminNotification(payload) {
  addNotification({
    roleTarget: 'admin',
    ...payload,
  })
}

export function getNotificationsForCurrentUser(currentUser) {
  if (!currentUser) return []
  return getSmartNotificationsForUser(currentUser.id)
}

export function markNotificationRead(notificationId) {
  markSmartNotificationRead(notificationId)
}

export function markAllNotificationsRead(currentUser) {
  if (!currentUser) return
  markAllSmartNotificationsRead(currentUser.id)
}
