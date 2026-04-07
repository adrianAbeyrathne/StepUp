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

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const newSession = {
        id: Date.now().toString(),
        classroomId,
        title: formValues.title,
        description: formValues.description,
        date: formValues.date,
        startTime: formValues.startTime,
        endTime: formValues.endTime,
        meetingLink: formValues.meetingLink || `https://meet.jit.si/stepup-${Date.now().toString()}`,
        participants: formValues.participants || [],
        scheduledBy: currentUser?.fullName || currentUser?.name || 'Unknown',
        status: 'upcoming',
        isCompleted: false,
        createdAt: new Date().toISOString(),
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

      localStorage.setItem('classroomSessions', JSON.stringify([newSession, ...existing]))

      const notifications = safeReadArray('notifications')
      const calendarEvents = safeReadArray('calendarEvents')
      const actorName = currentUser?.fullName || currentUser?.name || 'Someone'

      const participantNotifications = []
      const participantEvents = []
      ;(Array.isArray(formValues.participants) ? formValues.participants : []).forEach((participant) => {
        if (!participant?.id) return

        participantNotifications.push({
          id: Date.now().toString() + Math.random(),
          userId: participant.id,
          title: 'New Session Scheduled',
          message: `${actorName} scheduled a session '${formValues.title}' on ${formValues.date}`,
          type: 'session',
          isRead: false,
          link: `/classrooms/${classroomId}`,
          createdAt: new Date().toISOString(),
        })

        participantEvents.push({
          id: Date.now().toString() + participant.id,
          userId: participant.id,
          title: formValues.title,
          category: 'Classroom Session',
          date: formValues.date,
          startTime: formValues.startTime,
          endTime: formValues.endTime,
          description: formValues.description,
          status: 'upcoming',
          relatedClassroomId: classroomId,
          createdAt: new Date().toISOString(),
        })
      })

      localStorage.setItem('notifications', JSON.stringify([...participantNotifications, ...notifications]))
      localStorage.setItem('calendarEvents', JSON.stringify([...participantEvents, ...calendarEvents]))

      showToast('Session scheduled successfully!', 'success')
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
            {isSubmitting ? 'Scheduling...' : 'Schedule Session'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
