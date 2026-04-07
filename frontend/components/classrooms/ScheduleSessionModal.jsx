import React, { useEffect, useState } from 'react'
import { X, Calendar, Link as LinkIcon } from 'lucide-react'
import { mockClassrooms } from '../../data/mockData'
import { CustomTimePicker } from '../ui/CustomTimePicker'
import { showToast } from '../ui/Toast'
import { UserParticipantSelector } from '../ui/UserParticipantSelector'

function safeParse(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback))
    return parsed
  } catch {
    return fallback
  }
}

function getUserRoleById(userId) {
  const users = safeParse('registeredUsers', [])
  const user = users.find((item) => item?.id?.toString() === userId?.toString())
  return (user?.role || '').toLowerCase()
}

function userLabel(user) {
  return user?.fullName || user?.name || user?.email || 'Unknown User'
}

function appendCalendarEvents(events) {
  if (!events.length) return
  const existing = safeParse('calendarEvents', [])
  const next = Array.isArray(existing) ? [...events, ...existing] : [...events]
  localStorage.setItem('calendarEvents', JSON.stringify(next))
}

function appendNotifications(items) {
  if (!items.length) return
  const existing = safeParse('notifications', [])
  const next = Array.isArray(existing) ? [...items, ...existing] : [...items]
  localStorage.setItem('notifications', JSON.stringify(next))
}

function grantParticipantsClassroomAccess(classroomId, participants = []) {
  if (!classroomId || !Array.isArray(participants) || participants.length === 0) return

  const byClassroom = safeParse('classroomMembersByClassroom', {})
  const currentMembers = Array.isArray(byClassroom?.[classroomId]) ? byClassroom[classroomId] : []
  const existingIds = new Set(currentMembers.map((member) => member?.userId?.toString()).filter(Boolean))

  const additions = participants
    .filter((person) => person?.id && !existingIds.has(person.id?.toString()))
    .map((person) => ({
      userId: person.id,
      userName: person.name || userLabel(person),
      role: 'member',
      avatar: person.avatar || '',
      joinedAt: new Date().toISOString(),
    }))

  if (!additions.length) return

  byClassroom[classroomId] = [...currentMembers, ...additions]
  localStorage.setItem('classroomMembersByClassroom', JSON.stringify(byClassroom))

  const created = safeParse('createdClassrooms', [])
  if (Array.isArray(created) && created.length > 0) {
    const nextCreated = created.map((item) => {
      if (item?.id?.toString() !== classroomId?.toString()) return item
      const memberCount = Array.isArray(byClassroom[classroomId]) ? byClassroom[classroomId].length : Number(item.memberCount || 1)
      return {
        ...item,
        memberCount,
        members: memberCount,
      }
    })
    localStorage.setItem('createdClassrooms', JSON.stringify(nextCreated))
  }
}

function removeSessionArtifacts(sessionId) {
  const sid = sessionId?.toString()
  if (!sid) return

  const calendarItems = safeParse('calendarEvents', [])
  const filteredCalendar = (Array.isArray(calendarItems) ? calendarItems : []).filter(
    (item) => !(item?.source === 'classroom_session' && item?.sessionId?.toString() === sid),
  )
  localStorage.setItem('calendarEvents', JSON.stringify(filteredCalendar))

  const notifications = safeParse('notifications', [])
  const filteredNotifications = (Array.isArray(notifications) ? notifications : []).filter(
    (item) => !(item?.source === 'classroom_session' && item?.sessionId?.toString() === sid),
  )
  localStorage.setItem('notifications', JSON.stringify(filteredNotifications))
}

function getClassroomById(classroomId) {
  const created = safeParse('createdClassrooms', [])
  const all = [...(Array.isArray(created) ? created : []), ...(Array.isArray(mockClassrooms) ? mockClassrooms : [])]
  return all.find((item) => item?.id?.toString() === classroomId?.toString()) || null
}

function extractClassroomStudents(classroomId, selectedParticipants = []) {
  const classroom = getClassroomById(classroomId)
  const memberMap = new Map()

  const addMember = (userId, role) => {
    if (!userId) return
    const key = userId.toString()
    const normalizedRole = (role || getUserRoleById(key) || '').toLowerCase()
    memberMap.set(key, normalizedRole)
  }

  const members = Array.isArray(classroom?.members) ? classroom.members : []
  members.forEach((member) => {
    if (member?.userId) addMember(member.userId, member.role)
    else if (member?.id) addMember(member.id, member.role)
    else if (typeof member === 'string' || typeof member === 'number') addMember(member, '')
  })

  const byClassroom = safeParse('classroomMembersByClassroom', {})
  const dynamicMembers = Array.isArray(byClassroom?.[classroomId]) ? byClassroom[classroomId] : []
  dynamicMembers.forEach((member) => addMember(member?.userId, member?.role))

  selectedParticipants.forEach((participant) => addMember(participant?.id, participant?.role))

  const studentIds = [...memberMap.entries()]
    .filter(([, role]) => role === 'student')
    .map(([userId]) => userId)

  const memberIds = [...memberMap.keys()]

  return {
    classroom,
    studentIds,
    memberIds,
  }
}

function normalizeParticipants(participants) {
  if (!Array.isArray(participants)) return []
  return participants
    .filter((person) => person?.id)
    .map((person) => ({
      id: person.id,
      name: person.name || person.fullName || 'Unknown User',
      role: (person.role || getUserRoleById(person.id) || 'student').toLowerCase(),
      avatar: person.avatar || '',
    }))
}

function toDateInputValue(value) {
  if (!value) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function parseTimeToMinutes(time) {
  const raw = String(time || '').trim()
  const m12 = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (m12) {
    const h = Number(m12[1])
    const mins = Number(m12[2])
    const period = m12[3].toUpperCase()
    const h24 = (h % 12) + (period === 'PM' ? 12 : 0)
    return h24 * 60 + mins
  }

  const m24 = raw.match(/^(\d{1,2}):(\d{2})$/)
  if (m24) return Number(m24[1]) * 60 + Number(m24[2])
  return 9 * 60
}

function minutesToTime(totalMinutes) {
  const h24 = Math.floor(totalMinutes / 60) % 24
  const mins = totalMinutes % 60
  const period = h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 % 12 || 12
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`
}

export function ScheduleSessionModal({
  isOpen,
  onClose,
  classroomId,
  currentUser,
  initialSession = null,
  mode = 'create',
  onSuccess,
}) {
  const buildInitialForm = () => ({
    title: initialSession?.title || '',
    description: initialSession?.description || '',
    date: toDateInputValue(initialSession?.date),
    time: initialSession?.time || '09:00 AM',
    duration: Number(initialSession?.duration) || 60,
    meetingLink: initialSession?.meetingLink || '',
    participants: normalizeParticipants(initialSession?.participants),
  })

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '09:00 AM',
    duration: 60,
    meetingLink: '',
    participants: [],
  })
  const [errors, setErrors] = useState({})
  const [participantQuery, setParticipantQuery] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setFormData(buildInitialForm())
    setParticipantQuery('')
    setErrors({})
  }, [isOpen, initialSession])

  if (!isOpen) return null

  const validateMeetingLink = (url) => {
    if (!url || url.trim() === '') {
      return true
    }
    const urlPattern = /^https?:\/\/.+\..+/i
    return urlPattern.test(url)
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!formData.title.trim()) {
      setErrors({ title: 'Please enter a session title' })
      return
    }

    if (!formData.date) {
      setErrors({ date: 'Please select a date' })
      return
    }

    if (formData.meetingLink && !validateMeetingLink(formData.meetingLink)) {
      setErrors({ meetingLink: 'Please enter a valid URL (must start with http:// or https://)' })
      return
    }

    const sessionId = initialSession?.id?.toString() || Date.now().toString()
    const normalizedParticipants = normalizeParticipants(formData.participants)

    const newSession = {
      id: sessionId,
      classroomId,
      scheduledBy: currentUser?.fullName || currentUser?.name || 'Unknown',
      scheduledById: currentUser?.id || initialSession?.scheduledById || null,
      title: formData.title.trim(),
      description: formData.description.trim(),
      date: formData.date,
      time: formData.time,
      duration: parseInt(formData.duration, 10),
      meetingLink: formData.meetingLink.trim() || null,
      participants: normalizedParticipants,
      createdAt: initialSession?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    try {
      const existing = safeParse('classroomSessions', [])
      const sessionList = Array.isArray(existing) ? existing : []
      const withoutCurrent = sessionList.filter((session) => session?.id?.toString() !== sessionId)
      localStorage.setItem('classroomSessions', JSON.stringify([newSession, ...withoutCurrent]))

      // Session participants should immediately gain classroom access.
      grantParticipantsClassroomAccess(classroomId, normalizedParticipants)

      removeSessionArtifacts(sessionId)

      const actorName = currentUser?.fullName || currentUser?.name || 'Classroom Member'
      const startMinutes = parseTimeToMinutes(newSession.time || '09:00 AM')
      const endMinutes = startMinutes + Number(newSession.duration || 60)
      const endTime = minutesToTime(endMinutes)

      const { classroom, studentIds, memberIds } = extractClassroomStudents(classroomId, normalizedParticipants)
      const classroomName = classroom?.name || 'Classroom'
      const sessionDate = newSession.date || new Date().toISOString().slice(0, 10)
      const sessionTime = newSession.time || '09:00 AM'

      const selectedParticipantIds = normalizedParticipants
        .map((person) => person?.id?.toString())
        .filter(Boolean)

      const fallbackMemberAudience = [...new Set([...studentIds, ...memberIds].map((id) => id?.toString()).filter(Boolean))]
      const recipientIds = (selectedParticipantIds.length > 0 ? selectedParticipantIds : fallbackMemberAudience)
        .filter((userId) => userId !== currentUser?.id?.toString())

      const stamp = Date.now()

      const studentCalendarEvents = recipientIds.map((studentId, index) => ({
        id: `${stamp}_${sessionId}_${studentId}_cal_${index}`,
        title: newSession.title,
        category: 'classroomSessions',
        date: sessionDate,
        startTime: sessionTime,
        endTime,
        description: newSession.description,
        createdBy: actorName,
        classroomId,
        classroomName,
        userId: studentId,
        status: 'upcoming',
        source: 'classroom_session',
        sessionId,
        link: `/classrooms/${classroomId}`,
        createdAt: new Date().toISOString(),
      }))

      const studentNotifications = recipientIds.map((studentId, index) => ({
        id: `${stamp}_${sessionId}_${studentId}_noti_${index}`,
        userId: studentId,
        title: mode === 'edit' ? 'Session Updated' : 'New Session Scheduled',
        message:
          mode === 'edit'
            ? `${actorName} updated '${newSession.title}' in ${classroomName} (${sessionDate} at ${sessionTime}).`
            : `${actorName} scheduled '${newSession.title}' in ${classroomName} on ${sessionDate} at ${sessionTime}.`,
        type: 'session',
        isRead: false,
        link: `/classrooms/${classroomId}`,
        source: 'classroom_session',
        sessionId,
        createdAt: new Date().toISOString(),
      }))

      const tutorOwnEvent = currentUser?.id
        ? {
            id: `${stamp}_${sessionId}_${currentUser.id}_owner`,
            title: newSession.title,
            category: 'classroomSessions',
            date: sessionDate,
            startTime: sessionTime,
            endTime,
            description: newSession.description,
            createdBy: actorName,
            classroomId,
            classroomName,
            userId: currentUser.id,
            status: 'upcoming',
            source: 'classroom_session',
            sessionId,
            link: `/classrooms/${classroomId}`,
            createdAt: new Date().toISOString(),
          }
        : null

      appendCalendarEvents(tutorOwnEvent ? [tutorOwnEvent, ...studentCalendarEvents] : studentCalendarEvents)
      appendNotifications(studentNotifications)

      showToast(mode === 'edit' ? 'Session updated successfully.' : 'Session scheduled successfully.', 'success')
      onSuccess(newSession)
      onClose()

      setFormData({
        title: '',
        description: '',
        date: '',
        time: '09:00 AM',
        duration: 60,
        meetingLink: '',
        participants: [],
      })
      setParticipantQuery('')
      setErrors({})
    } catch (err) {
      console.error('Error scheduling session:', err)
      showToast('Failed to save session.', 'error')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 backdrop-blur-sm p-4 sm:p-6">
      <div className="bg-gray-900 rounded-xl shadow-2xl w-full max-w-2xl border border-gray-700 my-auto max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3rem)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-gray-700 sticky top-0 bg-gray-900 z-10">
          <h2 className="text-xl font-semibold text-white">{mode === 'edit' ? 'Edit Session' : 'Schedule Session'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Session Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Study Session - Chapter 3"
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="What will you cover in this session?"
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Date *</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Time *</label>
              <CustomTimePicker
                value={formData.time}
                onChange={(next) => setFormData((prev) => ({ ...prev, time: next }))}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Duration (minutes) *</label>
            <input
              type="number"
              required
              min="15"
              max="180"
              step="15"
              value={formData.duration}
              onChange={(e) => setFormData((prev) => ({ ...prev, duration: e.target.value }))}
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Participants</label>
            <UserParticipantSelector
              currentUser={currentUser}
              participants={formData.participants}
              query={participantQuery}
              onQueryChange={setParticipantQuery}
              onAdd={(participant) => {
                setFormData((prev) => {
                  if (prev.participants.some((p) => p.id?.toString() === participant.id?.toString())) return prev
                  return { ...prev, participants: [...prev.participants, participant] }
                })
                setParticipantQuery('')
              }}
              onRemove={(participantId) => {
                setFormData((prev) => ({
                  ...prev,
                  participants: prev.participants.filter((p) => p.id?.toString() !== participantId?.toString()),
                }))
              }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">External Meeting Link (Optional)</label>
            <div className="relative">
              <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={formData.meetingLink}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, meetingLink: e.target.value }))
                  if (errors.meetingLink) setErrors({})
                }}
                placeholder="https://zoom.us/j/... or https://teams.microsoft.com/..."
                className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            {errors.meetingLink && <p className="mt-1 text-sm text-red-400">{errors.meetingLink}</p>}
            <p className="mt-1 text-xs text-gray-400">Leave blank to use built-in video call, or add a Zoom/Teams link</p>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 text-gray-300 hover:text-white transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              <Calendar className="h-4 w-4" />
              {mode === 'edit' ? 'Save Changes' : 'Schedule Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
