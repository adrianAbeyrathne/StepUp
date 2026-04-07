import { addCalendarEventForUsers, addNotificationToUsers } from './notificationHelper'

export const CLASSROOM_COLLAB_KEYS = {
  members: 'classroomMembersByClassroom',
  requests: 'classroomJoinRequestsByClassroom',
  sessions: 'classroomSessions',
}

const CLASSROOM_UPDATE_EVENT = 'stepup-classrooms-updated'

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

function readMap(key) {
  const map = readJSON(key, {})
  return map && typeof map === 'object' ? map : {}
}

function writeMap(key, value) {
  writeJSON(key, value)
}

function readArray(key) {
  const list = readJSON(key, [])
  return Array.isArray(list) ? list : []
}

function emitClassroomUpdate(detail = {}) {
  try {
    window.dispatchEvent(new CustomEvent(CLASSROOM_UPDATE_EVENT, {
      detail: { at: Date.now(), ...detail },
    }))
  } catch {
    // noop
  }
}

export function getClassroomUpdateEventName() {
  return CLASSROOM_UPDATE_EVENT
}

export function getPendingMembershipEntries(classroomId) {
  const map = readMap(CLASSROOM_COLLAB_KEYS.requests)
  const list = map[classroomId]
  return Array.isArray(list) ? list : []
}

export function setPendingMembershipEntries(classroomId, entries) {
  const map = readMap(CLASSROOM_COLLAB_KEYS.requests)
  map[classroomId] = Array.isArray(entries) ? entries : []
  writeMap(CLASSROOM_COLLAB_KEYS.requests, map)
  emitClassroomUpdate({ classroomId, source: 'requests' })
  return map[classroomId]
}

export function getClassroomMembers(classroomId, fallback = []) {
  const map = readMap(CLASSROOM_COLLAB_KEYS.members)
  if (Array.isArray(map[classroomId])) return map[classroomId]
  return Array.isArray(fallback) ? fallback : []
}

export function setClassroomMembers(classroomId, members) {
  const map = readMap(CLASSROOM_COLLAB_KEYS.members)
  map[classroomId] = Array.isArray(members) ? members : []
  writeMap(CLASSROOM_COLLAB_KEYS.members, map)
  emitClassroomUpdate({ classroomId, source: 'members' })
  return map[classroomId]
}

export function syncClassroomSessionsToCalendar(userIds, classroomId, classroomName = 'Classroom') {
  const ids = [...new Set((Array.isArray(userIds) ? userIds : [userIds]).map((id) => id?.toString()).filter(Boolean))]
  if (!ids.length) return 0

  const sessions = readArray(CLASSROOM_COLLAB_KEYS.sessions)
    .filter((session) => session?.classroomId?.toString() === classroomId?.toString())

  if (!sessions.length) return 0

  let added = 0
  sessions.forEach((session) => {
    const title = `Classroom Session: ${session?.title || classroomName}`
    addCalendarEventForUsers(
      ids,
      title,
      'Classroom Session',
      session?.date,
      session?.startTime || session?.time || '09:00 AM',
      session?.endTime || '10:00 AM',
      `Synced from '${classroomName}'`,
      {
        sourceType: 'classroom_session_sync',
        relatedClassroomId: classroomId,
        relatedSessionId: session?.id || null,
      },
    )
    added += ids.length
  })

  emitClassroomUpdate({ classroomId, source: 'calendar-sync' })
  return added
}

export function createInvitations({ classroom, ownerUser, invitees = [] }) {
  const classroomId = classroom?.id || classroom?._id
  if (!classroomId || !invitees.length) return []

  const existing = getPendingMembershipEntries(classroomId)
  const existingByUser = new Set(existing.map((entry) => entry?.userId?.toString()).filter(Boolean))

  const ownerName = ownerUser?.fullName || ownerUser?.name || classroom?.ownerName || 'Classroom Owner'
  const nextEntries = [...existing]
  const created = []

  invitees.forEach((invitee) => {
    const userId = invitee?.id?.toString()
    if (!userId || existingByUser.has(userId)) return

    const entry = {
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      classroomId,
      userId,
      userName: invitee?.fullName || invitee?.name || invitee?.email || 'Student',
      flowType: 'invitation',
      status: 'pending',
      invitedAt: new Date().toISOString(),
      invitedById: ownerUser?.id || classroom?.ownerId || null,
      invitedByName: ownerName,
    }

    nextEntries.push(entry)
    created.push(entry)
  })

  if (created.length > 0) {
    setPendingMembershipEntries(classroomId, nextEntries)

    addNotificationToUsers(
      created.map((entry) => entry.userId),
      'Classroom Invitation',
      `${ownerName} invited you to join '${classroom?.name || 'a classroom'}'.`,
      'classroom',
      `/classrooms/${classroomId}`,
    )
  }

  return created
}

export function createJoinRequest({ classroom, user }) {
  const classroomId = classroom?.id || classroom?._id
  if (!classroomId || !user?.id) return { ok: false, reason: 'invalid-user' }

  const entries = getPendingMembershipEntries(classroomId)
  const current = entries.find((entry) => entry?.userId?.toString() === user.id?.toString() && entry?.status === 'pending')
  if (current) return { ok: false, reason: 'already-pending' }

  const request = {
    id: `jr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    classroomId,
    userId: user.id,
    userName: user.fullName || user.name || user.email || 'Student',
    flowType: 'join_request',
    status: 'pending',
    requestedAt: new Date().toISOString(),
    requestedDate: new Date().toLocaleDateString('en-GB'),
  }

  setPendingMembershipEntries(classroomId, [request, ...entries])

  const ownerId = classroom?.ownerId
  if (ownerId) {
    addNotificationToUsers(
      [ownerId],
      'New Join Request',
      `${request.userName} requested to join '${classroom?.name || 'your classroom'}'.`,
      'join_request',
      `/classrooms/${classroomId}`,
    )
  }

  return { ok: true, request }
}

export function respondToInvitation({ classroom, user, decision }) {
  const classroomId = classroom?.id || classroom?._id
  if (!classroomId || !user?.id) return { ok: false, reason: 'invalid-input' }

  const entries = getPendingMembershipEntries(classroomId)
  const invitation = entries.find((entry) => (
    entry?.flowType === 'invitation' &&
    entry?.status === 'pending' &&
    entry?.userId?.toString() === user.id?.toString()
  ))

  if (!invitation) return { ok: false, reason: 'not-found' }

  const nextEntries = entries.map((entry) => {
    if (entry.id !== invitation.id) return entry
    return {
      ...entry,
      status: decision === 'accept' ? 'accepted' : 'rejected',
      respondedAt: new Date().toISOString(),
    }
  })
  setPendingMembershipEntries(classroomId, nextEntries)

  const responderName = user.fullName || user.name || user.email || 'Student'
  const ownerId = classroom?.ownerId || invitation?.invitedById
  if (ownerId) {
    addNotificationToUsers(
      [ownerId],
      'Invitation Response',
      `${responderName} ${decision === 'accept' ? 'accepted' : 'rejected'} your classroom invitation for '${classroom?.name || 'classroom'}'.`,
      decision === 'accept' ? 'join_approved' : 'join_rejected',
      `/classrooms/${classroomId}`,
    )
  }

  if (decision === 'accept') {
    const members = getClassroomMembers(classroomId)
    const exists = members.some((item) => item?.userId?.toString() === user.id?.toString())
    if (!exists) {
      setClassroomMembers(classroomId, [
        ...members,
        {
          userId: user.id,
          userName: responderName,
          role: 'member',
          avatar: user.avatar,
          joinedAt: new Date().toISOString(),
        },
      ])
    }

    syncClassroomSessionsToCalendar([user.id], classroomId, classroom?.name)
  }

  return { ok: true, invitation }
}

export function resolveJoinRequest({ classroom, requestId, decision }) {
  const classroomId = classroom?.id || classroom?._id
  if (!classroomId || !requestId) return { ok: false, reason: 'invalid-input' }

  const entries = getPendingMembershipEntries(classroomId)
  const request = entries.find((entry) => entry?.id === requestId && entry?.flowType === 'join_request')
  if (!request) return { ok: false, reason: 'not-found' }

  const nextEntries = entries.map((entry) => {
    if (entry.id !== request.id) return entry
    return {
      ...entry,
      status: decision === 'approve' ? 'approved' : 'denied',
      respondedAt: new Date().toISOString(),
    }
  })
  setPendingMembershipEntries(classroomId, nextEntries)

  if (decision === 'approve') {
    const members = getClassroomMembers(classroomId)
    const exists = members.some((item) => item?.userId?.toString() === request.userId?.toString())
    if (!exists) {
      setClassroomMembers(classroomId, [
        ...members,
        {
          userId: request.userId,
          userName: request.userName,
          role: 'member',
          avatar: request.userAvatar,
          joinedAt: new Date().toISOString(),
        },
      ])
    }

    syncClassroomSessionsToCalendar([request.userId], classroomId, classroom?.name)
  }

  addNotificationToUsers(
    [request.userId],
    decision === 'approve' ? 'Join Request Approved' : 'Join Request Denied',
    decision === 'approve'
      ? `Your request to join '${classroom?.name || 'this classroom'}' was approved.`
      : `Your request to join '${classroom?.name || 'this classroom'}' was denied.`,
    decision === 'approve' ? 'join_approved' : 'join_rejected',
    `/classrooms/${classroomId}`,
  )

  return { ok: true, request }
}
