const CLASSROOM_UPDATE_EVENT = 'stepup-classrooms-updated'

const KEYS = {
  invitations: 'classroomInvitations',
  joinRequests: 'classroomJoinRequests',
  joinedClassrooms: 'joinedClassrooms',
  members: 'classroomMembersByClassroom',
  notifications: 'notifications',
  calendarEvents: 'calendarEvents',
  invitedByUser: 'invitedClassroomsByUser',
}

function createId() {
  return Date.now().toString() + Math.random().toString(36).slice(2)
}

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
    return true
  } catch {
    return false
  }
}

function readMap(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeMap(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value && typeof value === 'object' ? value : {}))
    return true
  } catch {
    return false
  }
}

function appendNotifications(items) {
  if (!Array.isArray(items) || !items.length) return
  const current = readArray(KEYS.notifications)
  writeArray(KEYS.notifications, [...items, ...current])
}

function appendCalendarEvents(items) {
  if (!Array.isArray(items) || !items.length) return
  const current = readArray(KEYS.calendarEvents)
  writeArray(KEYS.calendarEvents, [...items, ...current])
}

function emitClassroomUpdate(detail = {}) {
  try {
    window.dispatchEvent(new CustomEvent(CLASSROOM_UPDATE_EVENT, {
      detail: { at: Date.now(), ...detail },
    }))
  } catch {
    // no-op
  }
}

function ensureMember(classroomId, user) {
  if (!classroomId || !user?.id) return false

  const map = readMap(KEYS.members)
  const existing = Array.isArray(map[classroomId]) ? map[classroomId] : []
  const already = existing.some((member) => member?.userId?.toString() === user.id?.toString())
  if (already) return false

  map[classroomId] = [
    ...existing,
    {
      userId: user.id,
      userName: user.fullName || user.name || user.userName || 'Student',
      role: 'member',
      avatar: user.avatar,
      joinedAt: new Date().toISOString(),
    },
  ]
  writeMap(KEYS.members, map)
  return true
}

function ensureJoinedClassroom(classroomId, userId) {
  if (!classroomId || !userId) return false
  const existing = readArray(KEYS.joinedClassrooms)
  const already = existing.some((item) => (
    item?.classroomId?.toString() === classroomId?.toString() &&
    item?.userId?.toString() === userId?.toString()
  ))
  if (already) return false

  const next = [
    ...existing,
    {
      classroomId,
      userId,
      joinedAt: new Date().toISOString(),
    },
  ]
  writeArray(KEYS.joinedClassrooms, next)
  return true
}

function setInvitedStatus(userId, classroom, status = 'invited') {
  if (!userId || !classroom?.id) return
  const map = readMap(KEYS.invitedByUser)
  const list = Array.isArray(map[userId]) ? map[userId] : []
  const filtered = list.filter((entry) => entry?.classroomId?.toString() !== classroom.id?.toString())

  filtered.push({
    classroomId: classroom.id,
    classroomName: classroom.name || 'Classroom',
    classroomModule: classroom.module || 'Unknown Module',
    status,
    updatedAt: new Date().toISOString(),
  })

  map[userId] = filtered
  writeMap(KEYS.invitedByUser, map)
}

function markInvitedStatusResolved(userId, classroomId, status) {
  if (!userId || !classroomId) return
  const map = readMap(KEYS.invitedByUser)
  const list = Array.isArray(map[userId]) ? map[userId] : []
  map[userId] = list.map((entry) => {
    if (entry?.classroomId?.toString() !== classroomId?.toString()) return entry
    return {
      ...entry,
      status,
      updatedAt: new Date().toISOString(),
    }
  })
  writeMap(KEYS.invitedByUser, map)
}

function toDisplayDate(dateInput) {
  try {
    return new Date(dateInput || Date.now()).toLocaleDateString('en-GB')
  } catch {
    return new Date().toLocaleDateString('en-GB')
  }
}

function createInvitationAcceptedCalendarEvent(invitation, userId) {
  return {
    id: Date.now().toString() + userId,
    userId,
    title: `Joined: ${invitation.classroomName}`,
    category: 'Classroom Session',
    date: toDisplayDate(new Date()),
    startTime: null,
    endTime: null,
    description: `You accepted an invitation to join '${invitation.classroomName}' for ${invitation.classroomModule}. Invited by ${invitation.invitedByName}.`,
    status: 'upcoming',
    isCompleted: false,
    relatedClassroomId: invitation.classroomId,
    createdAt: new Date().toISOString(),
  }
}

function createJoinApprovedCalendarEvent(request, userId) {
  return {
    id: Date.now().toString() + userId,
    userId,
    title: `Joined: ${request.classroomName}`,
    category: 'Classroom Session',
    date: toDisplayDate(new Date()),
    startTime: null,
    endTime: null,
    description: `Your request to join '${request.classroomName}' was approved by ${request.ownerName}.`,
    status: 'upcoming',
    isCompleted: false,
    relatedClassroomId: request.classroomId,
    createdAt: new Date().toISOString(),
  }
}

function findInvitation({ classroomId, userId, invitationId }) {
  const invitations = readArray(KEYS.invitations)
  return invitations.find((inv) => {
    if (invitationId && inv?.id?.toString() === invitationId?.toString()) return true
    return (
      inv?.classroomId?.toString() === classroomId?.toString() &&
      inv?.invitedUserId?.toString() === userId?.toString() &&
      inv?.status === 'pending'
    )
  })
}

export function getClassroomUpdateEventName() {
  return CLASSROOM_UPDATE_EVENT
}

export function getPendingMembershipEntries(classroomId) {
  const invitationEntries = readArray(KEYS.invitations)
    .filter((inv) => inv?.classroomId?.toString() === classroomId?.toString())
    .map((inv) => ({
      id: inv.id,
      classroomId: inv.classroomId,
      userId: inv.invitedUserId,
      userName: inv.invitedUserName,
      invitedById: inv.invitedByUserId,
      invitedByName: inv.invitedByName,
      status: inv.status,
      flowType: 'invitation',
      createdAt: inv.createdAt,
      respondedAt: inv.respondedAt,
    }))

  const requestEntries = readArray(KEYS.joinRequests)
    .filter((req) => req?.classroomId?.toString() === classroomId?.toString())
    .map((req) => ({
      id: req.id,
      classroomId: req.classroomId,
      userId: req.requestedByUserId,
      userName: req.requestedByName,
      ownerId: req.ownerId,
      ownerName: req.ownerName,
      status: req.status,
      flowType: 'join_request',
      requestedDate: toDisplayDate(req.createdAt),
      createdAt: req.createdAt,
      respondedAt: req.respondedAt,
    }))

  return [...invitationEntries, ...requestEntries]
}

export function createInvitations({ classroom, ownerUser, invitees = [] }) {
  if (!classroom?.id || !Array.isArray(invitees) || invitees.length === 0) return []

  const ownerName = ownerUser?.fullName || ownerUser?.name || classroom.ownerName || 'Classroom Owner'
  const ownerId = ownerUser?.id || classroom.ownerId || 'unknown'
  const current = readArray(KEYS.invitations)
  const created = []

  invitees.forEach((invitee) => {
    const invitedUserId = invitee?.id?.toString()
    if (!invitedUserId) return

    const duplicatePending = current.some((inv) => (
      inv?.classroomId?.toString() === classroom.id?.toString() &&
      inv?.invitedUserId?.toString() === invitedUserId &&
      inv?.status === 'pending'
    ))
    if (duplicatePending) return

    const invitation = {
      id: createId(),
      classroomId: classroom.id,
      classroomName: classroom.name || 'Untitled Classroom',
      classroomModule: classroom.module || 'Unknown Module',
      invitedUserId,
      invitedUserName: invitee?.fullName || invitee?.name || 'Student',
      invitedByUserId: ownerId,
      invitedByName: ownerName,
      status: 'pending',
      createdAt: new Date().toISOString(),
      respondedAt: null,
    }

    current.unshift(invitation)
    created.push(invitation)
    setInvitedStatus(invitedUserId, classroom, 'invited')
  })

  if (created.length > 0) {
    writeArray(KEYS.invitations, current)

    const notifications = created.map((invitation) => ({
      id: Date.now().toString() + invitation.invitedUserId,
      userId: invitation.invitedUserId,
      title: 'Classroom Invitation 🎓',
      message: `${ownerName} invited you to join '${invitation.classroomName}' for ${invitation.classroomModule}. Accept or reject this invitation.`,
      type: 'classroom_invite',
      isRead: false,
      link: '/classrooms',
      classroomId: invitation.classroomId,
      invitationId: invitation.id,
      createdAt: new Date().toISOString(),
    }))

    appendNotifications(notifications)
    emitClassroomUpdate({ classroomId: classroom.id, source: 'createInvitations' })
  }

  return created
}

export function createJoinRequest({ classroom, user }) {
  if (!classroom?.id || !user?.id) return { ok: false, reason: 'invalid-user' }

  const requests = readArray(KEYS.joinRequests)
  const exists = requests.some((request) => (
    request?.classroomId?.toString() === classroom.id?.toString() &&
    request?.requestedByUserId?.toString() === user.id?.toString() &&
    request?.status === 'pending'
  ))

  if (exists) return { ok: false, reason: 'already-pending' }

  const request = {
    id: createId(),
    classroomId: classroom.id,
    classroomName: classroom.name || 'Untitled Classroom',
    requestedByUserId: user.id,
    requestedByName: user.fullName || user.name || 'Student',
    ownerId: classroom.ownerId || '',
    ownerName: classroom.ownerName || classroom.owner || 'Classroom Owner',
    status: 'pending',
    createdAt: new Date().toISOString(),
    respondedAt: null,
  }

  writeArray(KEYS.joinRequests, [request, ...requests])

  if (request.ownerId) {
    appendNotifications([
      {
        id: createId(),
        userId: request.ownerId,
        title: 'New Join Request',
        message: `${request.requestedByName} requested to join '${request.classroomName}'.`,
        type: 'join_request',
        isRead: false,
        link: `/classrooms/${request.classroomId}`,
        classroomId: request.classroomId,
        joinRequestId: request.id,
        createdAt: new Date().toISOString(),
      },
    ])
  }

  emitClassroomUpdate({ classroomId: classroom.id, source: 'createJoinRequest' })
  return { ok: true, request }
}

export function respondToInvitation({ classroom, user, decision, invitationId }) {
  const classroomId = classroom?.id || classroom?._id
  const userId = user?.id
  if (!classroomId || !userId) return { ok: false, reason: 'invalid-input' }

  const target = findInvitation({ classroomId, userId, invitationId })
  if (!target) return { ok: false, reason: 'not-found' }

  const invitations = readArray(KEYS.invitations)
  const nextStatus = decision === 'accept' ? 'accepted' : 'rejected'

  const updated = invitations.map((inv) => {
    if (inv?.id?.toString() !== target.id?.toString()) return inv
    return {
      ...inv,
      status: nextStatus,
      respondedAt: new Date().toISOString(),
    }
  })
  writeArray(KEYS.invitations, updated)
  markInvitedStatusResolved(userId, classroomId, nextStatus)

  const responderName = user.fullName || user.name || 'Student'
  const responseNotifications = [
    {
      id: createId(),
      userId: target.invitedByUserId,
      title: nextStatus === 'accepted' ? 'Invitation Accepted ✓' : 'Invitation Declined',
      message:
        nextStatus === 'accepted'
          ? `${responderName} accepted your invitation to join '${target.classroomName}'!`
          : `${responderName} declined your invitation to join '${target.classroomName}'.`,
      type: nextStatus === 'accepted' ? 'join_approved' : 'join_rejected',
      isRead: false,
      link: `/classrooms/${target.classroomId}`,
      createdAt: new Date().toISOString(),
    },
  ]

  if (nextStatus === 'accepted') {
    ensureJoinedClassroom(target.classroomId, userId)
    ensureMember(target.classroomId, user)
    appendCalendarEvents([createInvitationAcceptedCalendarEvent(target, userId)])
  }

  appendNotifications(responseNotifications)
  emitClassroomUpdate({ classroomId: classroomId, source: 'respondToInvitation' })

  return { ok: true, invitation: target, status: nextStatus }
}

export function resolveJoinRequest({ classroom, requestId, decision }) {
  const classroomId = classroom?.id || classroom?._id
  if (!classroomId || !requestId) return { ok: false, reason: 'invalid-input' }

  const requests = readArray(KEYS.joinRequests)
  const request = requests.find((item) => (
    item?.id?.toString() === requestId?.toString() &&
    item?.classroomId?.toString() === classroomId?.toString()
  ))

  if (!request) return { ok: false, reason: 'not-found' }

  const approved = decision === 'approve'
  const nextStatus = approved ? 'approved' : 'rejected'

  const updated = requests.map((item) => {
    if (item?.id?.toString() !== requestId?.toString()) return item
    return {
      ...item,
      status: nextStatus,
      respondedAt: new Date().toISOString(),
    }
  })
  writeArray(KEYS.joinRequests, updated)

  if (approved) {
    ensureJoinedClassroom(request.classroomId, request.requestedByUserId)
    ensureMember(request.classroomId, {
      id: request.requestedByUserId,
      fullName: request.requestedByName,
    })
    appendCalendarEvents([createJoinApprovedCalendarEvent(request, request.requestedByUserId)])
  }

  appendNotifications([
    {
      id: createId(),
      userId: request.requestedByUserId,
      title: approved ? 'Join Request Approved' : 'Join Request Rejected',
      message: approved
        ? `Your request to join '${request.classroomName}' was approved.`
        : `Your request to join '${request.classroomName}' was rejected.`,
      type: approved ? 'join_approved' : 'join_rejected',
      isRead: false,
      link: `/classrooms/${request.classroomId}`,
      classroomId: request.classroomId,
      joinRequestId: request.id,
      createdAt: new Date().toISOString(),
    },
  ])

  emitClassroomUpdate({ classroomId: classroomId, source: 'resolveJoinRequest' })
  return { ok: true, request: { ...request, status: nextStatus } }
}
