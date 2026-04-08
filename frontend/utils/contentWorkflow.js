import { addNotification } from './notificationHelper'

const MATERIALS_KEY = 'uploadedMaterials'
const REPORTS_KEY = 'reports'
const USERS_KEY = 'registeredUsers'
const FEEDBACK_KEY = 'materialFeedback'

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

export function getMaterialFeedback(materialId) {
  const materialKey = materialId?.toString()
  if (!materialKey) return []

  const all = readJSON(FEEDBACK_KEY, {})
  if (!all || typeof all !== 'object') return []

  const bucket = all?.[materialKey]
  const ratings = Array.isArray(bucket?.ratings) ? bucket.ratings : []
  if (ratings.length > 0) return ratings

  const legacyEntries = Array.isArray(bucket?.entries) ? bucket.entries : []
  return legacyEntries.filter((item) => Number.isInteger(Number(item?.rating)) && Number(item?.rating) >= 1 && Number(item?.rating) <= 5)
}

export function getMaterialComments(materialId) {
  const materialKey = materialId?.toString()
  if (!materialKey) return []

  const all = readJSON(FEEDBACK_KEY, {})
  if (!all || typeof all !== 'object') return []

  const bucket = all?.[materialKey]
  const comments = Array.isArray(bucket?.comments) ? bucket.comments : []
  if (comments.length > 0) return comments

  const legacyEntries = Array.isArray(bucket?.entries) ? bucket.entries : []
  return legacyEntries
    .filter((item) => String(item?.comment || '').trim())
    .map((item) => ({
      id: item?.id || `fc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId: item?.userId,
      userName: item?.userName || 'Unknown User',
      comment: String(item?.comment || '').trim(),
      createdAt: item?.createdAt || new Date().toISOString(),
    }))
}

function getMaterialFeedbackStore() {
  const all = readJSON(FEEDBACK_KEY, {})
  return all && typeof all === 'object' ? all : {}
}

function getLocalDateKey(value) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toDateString()
}

export function addMaterialRating({ materialId, userId, userName, rating }) {
  const materialKey = materialId?.toString()
  const voterId = userId?.toString()

  if (!materialKey) throw new Error('Material ID is required')
  if (!voterId) throw new Error('User ID is required')

  const score = Number(rating)
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    throw new Error('Rating must be an integer between 1 and 5')
  }

  const safeAll = getMaterialFeedbackStore()
  const existingRatings = Array.isArray(safeAll?.[materialKey]?.ratings)
    ? safeAll[materialKey].ratings
    : getMaterialFeedback(materialKey)

  if (existingRatings.some((item) => item?.userId?.toString() === voterId)) {
    throw new Error('You have already voted for this material')
  }

  const nextEntry = {
    id: `fr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId: voterId,
    userName: userName || 'Unknown User',
    rating: score,
    createdAt: new Date().toISOString(),
  }

  const existingComments = Array.isArray(safeAll?.[materialKey]?.comments)
    ? safeAll[materialKey].comments
    : getMaterialComments(materialKey)

  safeAll[materialKey] = {
    ratings: [nextEntry, ...existingRatings],
    comments: existingComments,
    updatedAt: new Date().toISOString(),
  }

  writeJSON(FEEDBACK_KEY, safeAll)
  return nextEntry
}

export function addMaterialComment({ materialId, userId, userName, comment }) {
  const materialKey = materialId?.toString()
  const commenterId = userId?.toString()

  if (!materialKey) throw new Error('Material ID is required')
  if (!commenterId) throw new Error('User ID is required')

  const cleanComment = String(comment || '').trim()
  if (!cleanComment) throw new Error('Comment is required')

  const wordCount = cleanComment.split(/\s+/).filter(Boolean).length
  if (wordCount > 50) {
    throw new Error('Comment cannot exceed 50 words')
  }

  const safeAll = getMaterialFeedbackStore()
  const existingComments = Array.isArray(safeAll?.[materialKey]?.comments)
    ? safeAll[materialKey].comments
    : getMaterialComments(materialKey)

  const todayKey = getLocalDateKey(new Date())
  const todayCommentsByUser = existingComments.filter((item) => (
    item?.userId?.toString() === commenterId && getLocalDateKey(item?.createdAt) === todayKey
  ))
  if (todayCommentsByUser.length >= 3) {
    throw new Error('You can add only 3 comments per day for this material')
  }

  const nextEntry = {
    id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId: commenterId,
    userName: userName || 'Unknown User',
    comment: cleanComment,
    createdAt: new Date().toISOString(),
  }

  const existingRatings = Array.isArray(safeAll?.[materialKey]?.ratings)
    ? safeAll[materialKey].ratings
    : getMaterialFeedback(materialKey)

  safeAll[materialKey] = {
    ratings: existingRatings,
    comments: [nextEntry, ...existingComments],
    updatedAt: new Date().toISOString(),
  }

  writeJSON(FEEDBACK_KEY, safeAll)
  return nextEntry
}

export function updateMaterialComment({ materialId, commentId, userId, comment }) {
  const materialKey = materialId?.toString()
  const editorId = userId?.toString()
  const targetCommentId = commentId?.toString()

  if (!materialKey) throw new Error('Material ID is required')
  if (!editorId) throw new Error('User ID is required')
  if (!targetCommentId) throw new Error('Comment ID is required')

  const cleanComment = String(comment || '').trim()
  if (!cleanComment) throw new Error('Comment is required')

  const wordCount = cleanComment.split(/\s+/).filter(Boolean).length
  if (wordCount > 50) {
    throw new Error('Comment cannot exceed 50 words')
  }

  const safeAll = getMaterialFeedbackStore()
  const existingComments = Array.isArray(safeAll?.[materialKey]?.comments)
    ? safeAll[materialKey].comments
    : getMaterialComments(materialKey)

  const target = existingComments.find((item) => item?.id?.toString() === targetCommentId)
  if (!target) throw new Error('Comment not found')
  if (target?.userId?.toString() !== editorId) {
    throw new Error('You can edit only your own comment')
  }

  const updatedComments = existingComments.map((item) => {
    if (item?.id?.toString() !== targetCommentId) return item
    return {
      ...item,
      comment: cleanComment,
      editedAt: new Date().toISOString(),
    }
  })

  const existingRatings = Array.isArray(safeAll?.[materialKey]?.ratings)
    ? safeAll[materialKey].ratings
    : getMaterialFeedback(materialKey)

  safeAll[materialKey] = {
    ratings: existingRatings,
    comments: updatedComments,
    updatedAt: new Date().toISOString(),
  }

  writeJSON(FEEDBACK_KEY, safeAll)
  return updatedComments.find((item) => item?.id?.toString() === targetCommentId) || null
}

export function deleteMaterialComment({ materialId, commentId, userId }) {
  const materialKey = materialId?.toString()
  const editorId = userId?.toString()
  const targetCommentId = commentId?.toString()

  if (!materialKey) throw new Error('Material ID is required')
  if (!editorId) throw new Error('User ID is required')
  if (!targetCommentId) throw new Error('Comment ID is required')

  const safeAll = getMaterialFeedbackStore()
  const existingComments = Array.isArray(safeAll?.[materialKey]?.comments)
    ? safeAll[materialKey].comments
    : getMaterialComments(materialKey)

  const target = existingComments.find((item) => item?.id?.toString() === targetCommentId)
  if (!target) throw new Error('Comment not found')
  if (target?.userId?.toString() !== editorId) {
    throw new Error('You can delete only your own comment')
  }

  const updatedComments = existingComments.filter((item) => item?.id?.toString() !== targetCommentId)
  const existingRatings = Array.isArray(safeAll?.[materialKey]?.ratings)
    ? safeAll[materialKey].ratings
    : getMaterialFeedback(materialKey)

  safeAll[materialKey] = {
    ratings: existingRatings,
    comments: updatedComments,
    updatedAt: new Date().toISOString(),
  }

  writeJSON(FEEDBACK_KEY, safeAll)
  return true
}

export function addMaterialFeedback({ materialId, userId, userName, rating, comment = '' }) {
  const ratingEntry = addMaterialRating({ materialId, userId, userName, rating })
  const cleanComment = String(comment || '').trim()
  if (cleanComment) {
    addMaterialComment({ materialId, userId, userName, comment: cleanComment })
  }
  return ratingEntry
}