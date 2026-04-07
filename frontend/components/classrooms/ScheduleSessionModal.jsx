import React, { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { CustomTimePicker } from '../ui/CustomTimePicker'
import { UserParticipantSelector } from '../ui/UserParticipantSelector'
import { showToast } from '../ui/Toast'

const initialValues = {
  title: '',
  description: '',
  date: '',
  startTime: '10:00 AM',
  endTime: '11:00 AM',
  meetingLink: '',
  participants: [],
}

function toDateInputValue(value) {
  if (!value) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [day, month, year] = value.split('/')
    return `${year}-${month}-${day}`
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''
  const y = parsed.getFullYear()
  const m = String(parsed.getMonth() + 1).padStart(2, '0')
  const d = String(parsed.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseLocalDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1)
}

function toMinutes(timeStr) {
  const raw = String(timeStr || '').trim()
  const match = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (!match) return 0
  const hour = Number(match[1])
  const minute = Number(match[2])
  const period = match[3].toUpperCase()
  const hour24 = (hour % 12) + (period === 'PM' ? 12 : 0)
  return (hour24 * 60) + minute
}

function safeReadArray(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function safeReadMap(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function findClassroomName(classroomId) {
  const created = safeReadArray('createdClassrooms')
  const foundCreated = created.find((item) => item?.id?.toString() === classroomId?.toString())
  if (foundCreated?.name) return foundCreated.name

  const shared = safeReadArray('classrooms')
  const foundShared = shared.find((item) => item?.id?.toString() === classroomId?.toString())
  return foundShared?.name || 'Classroom'
}

async function scheduleSessionViaApi({ classroomId, token, payload }) {
  if (!classroomId || !token) return null
  try {
    const response = await fetch(`/api/classrooms/${classroomId}/sessions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok || !body?.success) {
      throw new Error(body?.message || 'Unable to schedule session')
    }
    return body?.data || null
  } catch {
    return null
  }
}

export function ScheduleSessionModal({
  isOpen,
  onClose,
  onSuccess,
  classroomId,
  currentUser,
  initialSession,
}) {
  const [formValues, setFormValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isEditing = Boolean(initialSession?.id)

  useEffect(() => {
    if (!isOpen) return
    if (initialSession && typeof initialSession === 'object') {
      setFormValues({
        title: initialSession.title || '',
        description: initialSession.description || '',
        date: toDateInputValue(initialSession.date || ''),
        startTime: initialSession.startTime || initialSession.time || '10:00 AM',
        endTime: initialSession.endTime || '11:00 AM',
        meetingLink: initialSession.meetingLink || '',
        participants: Array.isArray(initialSession.participants) ? initialSession.participants : [],
      })
      return
    }
    setFormValues(initialValues)
    setErrors({})
  }, [isOpen, initialSession])

  if (!isOpen) return null

  const resetForm = () => {
    setFormValues(initialValues)
    setErrors({})
    setIsSubmitting(false)
  }

  const setField = (name, value) => {
    setFormValues((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const validate = () => {
    const nextErrors = {}
    if (!formValues.title.trim() || formValues.title.trim().length < 3) {
      nextErrors.title = 'Please enter a session title'
    }

    if (!formValues.date) {
      nextErrors.date = 'Please select a future date'
    } else {
      const selected = parseLocalDate(formValues.date)
      if (!selected || Number.isNaN(selected.getTime())) {
        nextErrors.date = 'Please select a future date'
      }
    }

    if (!formValues.startTime) {
      nextErrors.startTime = 'Please select a start time'
    }

    if (!formValues.endTime) {
      nextErrors.endTime = 'Please select an end time'
    }

    if (formValues.startTime && formValues.endTime) {
      const start = toMinutes(formValues.startTime)
      const end = toMinutes(formValues.endTime)
      if (end <= start) {
        nextErrors.endTime = 'End time must be after start time'
      }
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const nowIso = new Date().toISOString()
      const sessionId = isEditing ? initialSession.id : Date.now().toString()
      const previousParticipants = Array.isArray(initialSession?.participants) ? initialSession.participants : []
      const previousParticipantIds = new Set(
        previousParticipants.map((p) => p?.id?.toString()).filter(Boolean),
      )

      const newSession = {
        id: sessionId,
        classroomId,
        title: formValues.title,
        description: formValues.description,
        date: formValues.date,
        startTime: formValues.startTime,
        endTime: formValues.endTime,
        meetingLink: formValues.meetingLink || `https://meet.jit.si/stepup-${Date.now().toString()}`,
        participants: formValues.participants || [],
        scheduledBy: currentUser?.fullName || currentUser?.name || 'Unknown',
        scheduledById: currentUser?.id || null,
        status: 'upcoming',
        isCompleted: false,
        createdAt: initialSession?.createdAt || nowIso,
        updatedAt: nowIso,
      }

      if (!isEditing) {
        const token = localStorage.getItem('authToken')
        const apiPayload = {
          title: formValues.title,
          description: formValues.description,
          date: formValues.date,
          startTime: formValues.startTime,
          endTime: formValues.endTime,
          duration: Math.max(30, toMinutes(formValues.endTime) - toMinutes(formValues.startTime)),
          participants: (Array.isArray(formValues.participants) ? formValues.participants : []).map((p) => ({
            id: p?.id,
            name: p?.name,
            role: p?.role,
            email: p?.email,
          })),
        }

        const apiResult = await scheduleSessionViaApi({
          classroomId,
          token,
          payload: apiPayload,
        })

        if (apiResult?.session) {
          const sessionFromApi = apiResult.session
          const normalizedSession = {
            ...newSession,
            id: sessionFromApi._id || sessionFromApi.id || sessionId,
            date: formValues.date,
            startTime: sessionFromApi.startTime || formValues.startTime,
            endTime: sessionFromApi.endTime || formValues.endTime,
            createdAt: sessionFromApi.createdAt || nowIso,
            updatedAt: sessionFromApi.updatedAt || nowIso,
          }

          let existingSessions = []
          try {
            const raw = localStorage.getItem('classroomSessions')
            if (raw) {
              const parsed = JSON.parse(raw)
              existingSessions = Array.isArray(parsed) ? parsed : []
            }
          } catch {
            existingSessions = []
          }

          localStorage.setItem('classroomSessions', JSON.stringify([normalizedSession, ...existingSessions]))

          showToast('Session scheduled successfully! Added to member calendars.', 'success')
          if (typeof onSuccess === 'function') onSuccess()
          if (typeof onClose === 'function') onClose()
          resetForm()
          return
        }
      }

      let existing = []
      try {
        const raw = localStorage.getItem('classroomSessions')
        if (raw) {
          const parsed = JSON.parse(raw)
          existing = Array.isArray(parsed) ? parsed : []
        }
      } catch {
        existing = []
      }

      const nextSessions = isEditing
        ? existing.map((session) => (session?.id?.toString() === sessionId?.toString() ? newSession : session))
        : [newSession, ...existing]

      localStorage.setItem('classroomSessions', JSON.stringify(nextSessions))

      const notifications = safeReadArray('notifications')
      const calendarEvents = safeReadArray('calendarEvents')
      const membersMap = safeReadMap('classroomMembersByClassroom')
      const classroomMembers = Array.isArray(membersMap[classroomId]) ? membersMap[classroomId] : []
      const schedulerId = currentUser?.id?.toString()
      const schedulerName = currentUser?.fullName || currentUser?.name || 'Someone'
      const classroomName = findClassroomName(classroomId)

      const recipientMembers = classroomMembers.filter((member) => (
        member?.userId?.toString() && member?.userId?.toString() !== schedulerId
      ))

      const selectedParticipants = Array.isArray(newSession.participants) ? newSession.participants : []
      const selectedParticipantRecipients = selectedParticipants
        .map((p) => ({ userId: p?.id?.toString(), userName: p?.name || 'Participant' }))
        .filter((p) => p.userId && p.userId !== schedulerId)

      const mergedRecipientsMap = new Map()
      recipientMembers.forEach((member) => {
        mergedRecipientsMap.set(member.userId?.toString(), {
          userId: member.userId?.toString(),
          userName: member.userName || 'Member',
        })
      })
      selectedParticipantRecipients.forEach((participant) => {
        mergedRecipientsMap.set(participant.userId, participant)
      })

      const allRecipients = Array.from(mergedRecipientsMap.values())
      const recipientsForNotifications = isEditing
        ? selectedParticipantRecipients.filter((recipient) => !previousParticipantIds.has(recipient.userId))
        : allRecipients

      const memberNotifications = recipientsForNotifications.map((member) => ({
        id: Date.now().toString() + member.userId + Math.random().toString(36).slice(2),
        userId: member.userId,
        title: 'New Session Scheduled 📅',
        message: `${schedulerName} scheduled '${newSession.title}' on ${newSession.date} at ${newSession.startTime}. Added to your calendar.`,
        type: 'session',
        isRead: false,
        link: `/classrooms/${classroomId}`,
        createdAt: new Date().toISOString(),
      }))

      const memberEvents = recipientsForNotifications.map((member) => ({
        id: Date.now().toString() + member.userId,
        userId: member.userId,
        title: newSession.title,
        category: 'Classroom Session',
        date: newSession.date,
        startTime: newSession.startTime,
        endTime: newSession.endTime,
        description: newSession.description || `Session in classroom: ${classroomName}`,
        status: 'upcoming',
        isCompleted: false,
        reminder: '1 hour',
        relatedClassroomId: classroomId,
        createdAt: new Date().toISOString(),
      }))

      const schedulerEvent = schedulerId
        ? {
          id: Date.now().toString() + schedulerId,
          userId: schedulerId,
          title: newSession.title,
          category: 'My Sessions',
          date: newSession.date,
          startTime: newSession.startTime,
          endTime: newSession.endTime,
          description: newSession.description || `Session in classroom: ${classroomName}`,
          status: 'upcoming',
          isCompleted: false,
          reminder: '1 hour',
          relatedClassroomId: classroomId,
          createdAt: new Date().toISOString(),
        }
        : null

      localStorage.setItem('notifications', JSON.stringify([...memberNotifications, ...notifications]))
      localStorage.setItem(
        'calendarEvents',
        JSON.stringify([
          ...(!isEditing && schedulerEvent ? [schedulerEvent] : []),
          ...memberEvents,
          ...calendarEvents,
        ]),
      )

      showToast(isEditing ? 'Session updated successfully!' : 'Session scheduled successfully!', 'success')
      if (typeof onSuccess === 'function') onSuccess()
      if (typeof onClose === 'function') onClose()
      resetForm()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Schedule Session" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Session Title *</label>
          <input
            type="text"
            value={formValues.title}
            onChange={(e) => setField('title', e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          />
          {errors.title && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.title}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
          <textarea
            rows={3}
            value={formValues.description}
            onChange={(e) => setField('description', e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
          <input
            type="date"
            value={formValues.date}
            onChange={(e) => setField('date', e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          />
          {errors.date && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.date}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <CustomTimePicker
              label="Start Time *"
              value={formValues.startTime}
              onChange={(next) => setField('startTime', next)}
            />
            {errors.startTime && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.startTime}</p>}
          </div>
          <div>
            <CustomTimePicker
              label="End Time *"
              value={formValues.endTime}
              onChange={(next) => setField('endTime', next)}
            />
            {errors.endTime && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.endTime}</p>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Meeting Link</label>
          <input
            type="url"
            placeholder="https://meet.jit.si/your-room or Zoom link"
            value={formValues.meetingLink}
            onChange={(e) => setField('meetingLink', e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Leave blank to use Jitsi built-in video call, or add your own Zoom/Teams link</p>
        </div>

        <UserParticipantSelector
          participants={formValues.participants}
          onChange={(participants) => setField('participants', participants)}
          label="Participants"
        />

        <div className="flex gap-2 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={isSubmitting}>
            {isSubmitting ? (isEditing ? 'Updating...' : 'Scheduling...') : (isEditing ? 'Update Session' : 'Schedule Session')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
