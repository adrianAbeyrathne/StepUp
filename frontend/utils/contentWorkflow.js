import { addNotification } from './notificationHelper'

const MATERIALS_KEY = 'uploadedMaterials'
const REPORTS_KEY = 'reports'
const USERS_KEY = 'registeredUsers'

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

export function normalizeStatus(status) {
  const raw = String(status || '').trim().toLowerCase()
  if (raw === 'verified') return 'Verified'
  if (raw === 'rejected') return 'Rejected'
  if (raw === 'under review' || raw === 'under-review') return 'Under Review'
  if (raw === 'flagged') return 'Flagged'
  return 'Pending Verification'
}

export function getCurrentUser() {
  return readJSON('currentUser', null)
}

export function getRegisteredUsers() {
  const users = readJSON(USERS_KEY, [])
  return Array.isArray(users) ? users : []
}

export function setRegisteredUsers(users) {
  return writeJSON(USERS_KEY, Array.isArray(users) ? users : [])
}

export function ensureUserDefaults() {
  const users = getRegisteredUsers()
  const next = users.map((user) => ({
    trustScore: typeof user?.trustScore === 'number' ? user.trustScore : 100,
    ...user,
  }))
  setRegisteredUsers(next)
}

export function getUserDisplayName(user) {
  if (!user) return 'Unknown User'
  if (typeof user === 'string') return user
  return user.fullName || user.name || user.email || 'Unknown User'
}

export function getUploadedMaterials() {
  const list = readJSON(MATERIALS_KEY, [])
  return Array.isArray(list) ? list : []
}

export function setUploadedMaterials(materials) {
  return writeJSON(MATERIALS_KEY, Array.isArray(materials) ? materials : [])
}

export function getMaterialById(id, options = {}) {
  const { includeHidden = false, includeRemoved = false } = options
  return getCombinedMaterials({ includeHidden, includeRemoved })
    .find((material) => material?.id?.toString() === id?.toString()) || null
}

export function getCombinedMaterials(options = {}) {
  const { includeHidden = false, includeRemoved = false } = options
  const list = getUploadedMaterials()
  return list.filter((item) => {
    if (!includeHidden && item?.isHidden) return false
    if (!includeRemoved && item?.isRemoved) return false
    return true
  })
}

export function setMaterialStatus(materialId, status, patch = {}) {
  const normalized = normalizeStatus(status)
  const next = getUploadedMaterials().map((material) => (
    material?.id?.toString() === materialId?.toString()
      ? { ...material, ...patch, status: normalized }
      : material
  ))
  setUploadedMaterials(next)
}

export function setMaterialHidden(materialId, isHidden) {
  const next = getUploadedMaterials().map((material) => (
    material?.id?.toString() === materialId?.toString()
      ? { ...material, isHidden: !!isHidden }
      : material
  ))
  setUploadedMaterials(next)
}

export function markMaterialRemoved(materialId) {
  const next = getUploadedMaterials().map((material) => (
    material?.id?.toString() === materialId?.toString()
      ? { ...material, isRemoved: true, removedAt: new Date().toISOString() }
      : material
  ))
  setUploadedMaterials(next)
}

export function decrementUploaderTrust(material, amount = 10) {
  const decrementBy = Number(amount) || 0
  const uploaderId = material?.uploaderId || material?.uploadedById
  if (!uploaderId) return
  const nextUsers = getRegisteredUsers().map((user) => {
    if (user?.id?.toString() !== uploaderId?.toString()) return user
    const currentTrust = typeof user?.trustScore === 'number' ? user.trustScore : 100
    return { ...user, trustScore: Math.max(0, currentTrust - decrementBy) }
  })
  setRegisteredUsers(nextUsers)
}

export function getReports() {
  const list = readJSON(REPORTS_KEY, [])
  return Array.isArray(list) ? list : []
}

export function addReport(report) {
  const next = {
    id: report?.id || `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    status: 'pending',
    createdAt: new Date().toISOString(),
    ...report,
  }
  const all = getReports()
  writeJSON(REPORTS_KEY, [next, ...all])
  return next
}

export function resolveReport(reportId, status = 'resolved') {
  const next = getReports().map((report) => (
    report?.id?.toString() === reportId?.toString()
      ? { ...report, status, resolvedAt: new Date().toISOString() }
      : report
  ))
  writeJSON(REPORTS_KEY, next)
}

export function addAdminNotification(payload = {}) {
  const users = getRegisteredUsers().filter((user) => String(user?.role || '').toLowerCase() === 'admin')
  users.forEach((admin) => {
    if (!admin?.id) return
    addNotification(
      admin.id,
      payload.title || 'New moderation event',
      payload.message || 'A new moderation event requires attention.',
      payload.type || 'moderation',
      payload.link || '/admin/moderation',
    )
  })
}

export function getNotificationsForCurrentUser(currentUser) {
  const all = readJSON('notifications', [])
  if (!Array.isArray(all)) return []
  const userId = currentUser?.id?.toString()
  if (!userId) return []
  return all.filter((item) => item?.userId?.toString?.() === userId || item?.userId === 'all')
}