
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  HelpCircle,
  Plus,
  Printer,
  Search,
  Share2,
  X,
  Edit2,
  Trash2,
  Ban,
  Clock,
  Users,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Badge } from '../components/ui/Badge'
import { showToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import { mockSessions } from '../data/mockData'
import { addNotificationToUsers } from '../utils/notificationHelper'
import { CustomTimePicker } from '../components/ui/CustomTimePicker'
import { UserParticipantSelector } from '../components/ui/UserParticipantSelector'

const STORAGE_KEYS = {
  calendarEvents: 'calendarEvents',
  tutorSessions: 'tutorSessions',
  classroomSessions: 'classroomSessions',
  calendarVisibility: 'calendarCategoryVisibility',
}

const CATEGORY_CONFIG = {
  mySessions: { label: 'My Sessions', color: '#2563eb' },
  classroomSessions: { label: 'Classroom Sessions', color: '#16a34a' },
  tutorSessions: { label: 'Tutor Sessions', color: '#7c3aed' },
  reminders: { label: 'Reminders', color: '#d97706' },
}

const VIEWS = [
  { key: 'day', label: 'Day' },
  { key: 'workWeek', label: 'Work Week' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
]

const STATUS_OPTIONS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
]

const REMINDER_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: '15', label: '15 minutes before' },
  { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' },
  { value: '1440', label: '1 day before' },
]

const START_MINUTES = 6 * 60
const END_MINUTES = 23 * 60
const SLOT_MINUTES = 30
const PX_PER_MINUTE = 1.25

const emptyForm = {
  title: '',
  category: 'mySessions',
  date: '',
  startTime: '09:00 AM',
  endTime: '10:00 AM',
  description: '',
  participants: [],
  reminder: 'none',
  repeat: 'none',
  weeklyDays: [],
  monthlyDay: 1,
}

function safeParse(key, fallback = []) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback))
    return parsed
  } catch {
    return fallback
  }
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function parseDateKey(key) {
  if (!key || typeof key !== 'string') return new Date()
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(key)) {
    const [day, month, year] = key.split('/').map(Number)
    return new Date(year, (month || 1) - 1, day || 1)
  }
  const [year, month, day] = key.split('-').map(Number)
  if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
    return new Date(year, (month || 1) - 1, day || 1)
  }
  const parsed = new Date(key)
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed
}

function parseTimeToMinutes(time) {
  const raw = String(time || '').trim()
  const m12 = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (m12) {
    const hour = Number(m12[1])
    const mins = Number(m12[2])
    const period = m12[3].toUpperCase()
    const h24 = (hour % 12) + (period === 'PM' ? 12 : 0)
    return h24 * 60 + mins
  }

  const m24 = raw.match(/^(\d{1,2}):(\d{2})$/)
  if (m24) {
    return Number(m24[1]) * 60 + Number(m24[2])
  }

  return 0
}

function minutesToTime(totalMinutes) {
  const clamped = Math.max(0, totalMinutes)
  const hour24 = Math.floor(clamped / 60)
  const minute = clamped % 60
  const period = hour24 >= 12 ? 'PM' : 'AM'
  const hour12 = hour24 % 12 || 12
  return `${pad(hour12)}:${pad(minute)} ${period}`
}

function normalizeTimeDisplay(time, fallback = '09:00 AM') {
  if (!time) return fallback
  return minutesToTime(parseTimeToMinutes(time))
}

function displayDateTime(event) {
  const date = parseDateKey(event.date).toLocaleDateString('en-GB')
  if (normalizeCategory(event.category) === 'reminders') return `${date} (All day)`
  return `${date} at ${event.startTime || '-'}`
}

function humanDuration(minutes) {
  const mins = Number(minutes) || 0
  const hrs = Math.floor(mins / 60)
  const rem = mins % 60
  if (hrs && rem) return `${hrs} hour${hrs > 1 ? 's' : ''} ${rem} minute${rem > 1 ? 's' : ''}`
  if (hrs) return `${hrs} hour${hrs > 1 ? 's' : ''}`
  return `${rem} minute${rem !== 1 ? 's' : ''}`
}

function isSameDay(a, b) {
  return dateKey(a) === dateKey(b)
}

function startOfWeek(inputDate) {
  const d = new Date(inputDate)
  d.setHours(0, 0, 0, 0)
  const diff = d.getDay()
  d.setDate(d.getDate() - diff)
  return d
}

function startOfWorkWeek(inputDate) {
  const d = new Date(inputDate)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diffToMonday)
  return d
}

function buildMonthGrid(date) {
  const monthStart = new Date(date.getFullYear(), date.getMonth(), 1)
  const gridStart = startOfWeek(monthStart)
  const days = []
  for (let i = 0; i < 42; i += 1) {
    const current = new Date(gridStart)
    current.setDate(gridStart.getDate() + i)
    days.push(current)
  }
  return days
}

function normalizeCategory(value) {
  const map = {
    mysessions: 'mySessions',
    'my sessions': 'mySessions',
    classroomsessions: 'classroomSessions',
    'classroom session': 'classroomSessions',
    'classroom sessions': 'classroomSessions',
    tutorsessions: 'tutorSessions',
    'tutor session': 'tutorSessions',
    'tutor sessions': 'tutorSessions',
    reminder: 'reminders',
    reminders: 'reminders',
  }
  if (!value) return 'mySessions'
  return map[String(value).toLowerCase().trim()] || 'mySessions'
}

function normalizeStatus(status, event) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'cancelled' || normalized === 'canceled') return 'cancelled'
  if (normalized === 'completed' || normalized === 'past') return 'completed'
  if (normalized === 'upcoming') return 'upcoming'
  if (normalized) return 'upcoming'

  const baseDate = parseDateKey(event.date)
  const endMinutes = normalizeCategory(event.category) === 'reminders'
    ? 0
    : parseTimeToMinutes(event.endTime || event.startTime || '00:00')
  const endDateTime = new Date(baseDate)
  endDateTime.setHours(Math.floor(endMinutes / 60), endMinutes % 60, 0, 0)
  return endDateTime.getTime() < Date.now() ? 'completed' : 'upcoming'
}

function isPastEvent(event) {
  const baseDate = parseDateKey(event.date)
  const endMinutes = normalizeCategory(event.category) === 'reminders'
    ? 0
    : parseTimeToMinutes(event.endTime || event.startTime || '00:00')
  const endDateTime = new Date(baseDate)
  endDateTime.setHours(Math.floor(endMinutes / 60), endMinutes % 60, 0, 0)
  return endDateTime.getTime() < Date.now()
}

function transformTutorSession(item) {
  if (!item || !item.date) return null
  const startTime = normalizeTimeDisplay(item.time || item.startTime || '09:00 AM')
  const duration = Number(item.duration) || 60
  const endTime = minutesToTime(parseTimeToMinutes(startTime) + duration)
  return {
    id: `tutor_${item.id || Date.now()}`,
    title: item.title || 'Tutor Session',
    category: 'tutorSessions',
    date: item.date,
    startTime,
    endTime,
    duration,
    description: item.description || '',
    participants: Array.isArray(item.enrolledStudents) ? item.enrolledStudents : [],
    reminder: 'none',
    repeat: 'none',
    status: normalizeStatus(item.status, { date: item.date, endTime }),
    createdBy: item.tutorName || 'Tutor',
    createdAt: item.createdAt || new Date().toISOString(),
    sourceType: 'tutorSessions',
  }
}

function transformClassroomSession(item) {
  if (!item || !item.date) return null
  const startTime = normalizeTimeDisplay(item.time || item.startTime || '09:00 AM')
  const duration = Number(item.duration) || 60
  const endTime = minutesToTime(parseTimeToMinutes(startTime) + duration)
  return {
    id: `classroom_${item.id || Date.now()}`,
    title: item.title || 'Classroom Session',
    category: 'classroomSessions',
    date: item.date,
    startTime,
    endTime,
    duration,
    description: item.description || '',
    participants: [],
    reminder: 'none',
    repeat: 'none',
    status: normalizeStatus(item.status || 'upcoming', { date: item.date, endTime }),
    createdBy: item.scheduledBy || 'Classroom',
    createdAt: item.createdAt || new Date().toISOString(),
    sourceType: 'classroomSessions',
  }
}

function transformMockSession(item) {
  if (!item || !item.date) return null
  const startTime = normalizeTimeDisplay(item.time || '09:00 AM')
  const duration = Number(item.duration) || 60
  const endTime = minutesToTime(parseTimeToMinutes(startTime) + duration)
  return {
    id: `mock_${item.id || Date.now()}`,
    title: item.title || 'Session',
    category: 'mySessions',
    date: item.date,
    startTime,
    endTime,
    duration,
    description: item.description || '',
    participants: Array.isArray(item.enrolledStudents) ? item.enrolledStudents : [],
    reminder: 'none',
    repeat: 'none',
    status: normalizeStatus(item.status || 'upcoming', { date: item.date, endTime }),
    createdBy: item.tutorName || 'System',
    createdAt: new Date().toISOString(),
    sourceType: 'mock',
  }
}

function transformSavedEvent(item) {
  if (!item || typeof item !== 'object') return null
  if (item.isDeleted) return { id: item.id, isDeleted: true }
  if (!item.date || !item.id) return null

  const category = normalizeCategory(item.category)
  const startTime = normalizeTimeDisplay(item.startTime || item.time || '09:00 AM')
  const computedEndTime = item.endTime || minutesToTime(parseTimeToMinutes(startTime) + (Number(item.duration) || 60))
  const duration = Number(item.duration) || Math.max(30, parseTimeToMinutes(computedEndTime) - parseTimeToMinutes(startTime))

  return {
    id: item.id,
    title: item.title || 'Untitled Event',
    category,
    date: item.date,
    startTime,
    endTime: computedEndTime,
    duration,
    description: item.description || '',
    participants: Array.isArray(item.participants) ? item.participants : [],
    reminder: item.reminder || 'none',
    repeat: item.repeat || 'none',
    weeklyDays: Array.isArray(item.weeklyDays) ? item.weeklyDays : [],
    monthlyDay: Number(item.monthlyDay) || 1,
    status: normalizeStatus(item.status, { date: item.date, endTime: computedEndTime }),
    createdBy: item.createdBy || 'User',
    createdAt: item.createdAt || new Date().toISOString(),
    sourceType: 'calendarEvents',
    userId: item.userId || 'all',
  }
}

function loadEvents() {
  try {
    let events = []
    try {
      const raw = localStorage.getItem('calendarEvents')
      if (raw) {
        const parsed = JSON.parse(raw)
        events = Array.isArray(parsed) ? parsed : []
      }
    } catch {
      events = []
    }

    const mockEvents = Array.isArray(mockSessions)
      ? mockSessions.map((s) => ({
        ...s,
        id: s.id || Date.now().toString(),
        title: s.title,
        category: 'Tutor Session',
        date: s.date,
        startTime: s.time || '10:00 AM',
        endTime: s.endTime || '11:00 AM',
        status: s.status || 'upcoming',
      }))
      : []

    return [...events, ...mockEvents]
      .filter((e) => e && typeof e === 'object' && e.title)
      .map((e) => {
        const startTime = normalizeTimeDisplay(e.startTime || e.time || '10:00 AM')
        const endTime = normalizeTimeDisplay(e.endTime || minutesToTime(parseTimeToMinutes(startTime) + 60), '11:00 AM')
        return {
          ...e,
          id: e.id || Date.now().toString(),
          category: normalizeCategory(e.category),
          startTime,
          endTime,
          status: normalizeStatus(e.status, { date: e.date, endTime }),
        }
      })
  } catch {
    return []
  }
}

async function loadEventsFromApi(userId) {
  const token = localStorage.getItem('authToken')
  if (!userId || !token) return null

  try {
    const response = await fetch('/api/calendar/events', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || !payload?.success || !Array.isArray(payload?.data)) return null

    return payload.data.map((item) => {
      const parsedDate = parseDateKey(item?.date)
      return {
        id: item?._id || item?.id || Date.now().toString(),
        title: item?.title || 'Untitled Event',
        category: normalizeCategory(item?.category),
        date: dateKey(parsedDate),
        startTime: normalizeTimeDisplay(item?.startTime || '09:00 AM'),
        endTime: normalizeTimeDisplay(item?.endTime || '10:00 AM'),
        duration: Number(item?.duration) || 60,
        description: item?.description || '',
        participants: Array.isArray(item?.participants) ? item.participants : [],
        reminder: item?.reminder || 'none',
        repeat: 'none',
        status: normalizeStatus(item?.status, {
          date: dateKey(parsedDate),
          endTime: normalizeTimeDisplay(item?.endTime || '10:00 AM'),
        }),
        createdBy: item?.createdBy || 'System',
        createdAt: item?.createdAt || new Date().toISOString(),
        sourceType: 'calendarApi',
        userId: item?.userId || userId,
      }
    })
  } catch {
    return null
  }
}

function mergeEventSources(apiEvents, localEvents, currentUserId) {
  const uid = String(currentUserId || '').trim()
  const safeApi = Array.isArray(apiEvents) ? apiEvents : []
  const safeLocal = Array.isArray(localEvents) ? localEvents : []

  const localScoped = safeLocal.filter((item) => {
    const owner = String(item?.userId || '').trim()
    if (!owner || owner === 'all') return true
    return !uid || owner === uid
  })

  const merged = new Map()
  localScoped.forEach((item) => {
    if (!item?.id) return
    merged.set(String(item.id), item)
  })

  safeApi.forEach((item) => {
    if (!item?.id) return
    merged.set(String(item.id), item)
  })

  return Array.from(merged.values())
}

function saveRecord(eventRecord) {
  const existing = safeParse(STORAGE_KEYS.calendarEvents, [])
  const cleaned = (Array.isArray(existing) ? existing : []).filter((item) => item?.id !== eventRecord.id)
  const withoutTombstone = cleaned.filter((item) => !(item?.isDeleted && item?.id === eventRecord.id))
  localStorage.setItem(STORAGE_KEYS.calendarEvents, JSON.stringify([...withoutTombstone, eventRecord]))
}

function deleteRecord(eventId, makeTombstone = false) {
  const existing = safeParse(STORAGE_KEYS.calendarEvents, [])
  const cleaned = (Array.isArray(existing) ? existing : []).filter((item) => item?.id !== eventId)
  if (makeTombstone) {
    cleaned.push({ id: eventId, isDeleted: true, deletedAt: new Date().toISOString() })
  }
  localStorage.setItem(STORAGE_KEYS.calendarEvents, JSON.stringify(cleaned))
}

function isExternalEventId(id) {
  return String(id || '').startsWith('tutor_') || String(id || '').startsWith('classroom_') || String(id || '').startsWith('mock_')
}

function getPeriodLabel(view, date) {
  if (view === 'month') return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  if (view === 'day') return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  const start = view === 'workWeek' ? startOfWorkWeek(date) : startOfWeek(date)
  const rangeDays = view === 'workWeek' ? 4 : 6
  const end = new Date(start)
  end.setDate(start.getDate() + rangeDays)
  if (start.getMonth() === end.getMonth()) {
    return `${start.toLocaleDateString('en-US', { month: 'long' })} ${start.getDate()} - ${end.getDate()}, ${end.getFullYear()}`
  }
  return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}

function buildDayLayout(eventsForDay) {
  const parsed = eventsForDay
    .map((event) => {
      const start = parseTimeToMinutes(event.startTime)
      const end = parseTimeToMinutes(event.endTime)
      return { event, start, end: Math.max(end, start + 30), col: 0, colCount: 1 }
    })
    .sort((a, b) => a.start - b.start)

  const active = []
  parsed.forEach((item) => {
    for (let i = active.length - 1; i >= 0; i -= 1) {
      if (active[i].end <= item.start) active.splice(i, 1)
    }
    const usedCols = new Set(active.map((a) => a.col))
    let col = 0
    while (usedCols.has(col)) col += 1
    item.col = col
    active.push(item)

    const overlaps = parsed.filter((candidate) => candidate.start < item.end && candidate.end > item.start)
    const maxCol = Math.max(...overlaps.map((o) => o.col), col)
    item.colCount = Math.max(1, maxCol + 1)
  })

  return parsed
}
function EventFormModal({
  isOpen,
  mode,
  value,
  errors,
  participantInput,
  onParticipantInput,
  onChange,
  onAddParticipant,
  onRemoveParticipant,
  currentUser,
  onClose,
  onSave,
}) {
  const isReminder = normalizeCategory(value.category) === 'reminders'
  const durationMinutes = Math.max(0, parseTimeToMinutes(value.endTime) - parseTimeToMinutes(value.startTime))

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={mode === 'edit' ? 'Edit Event' : 'Create New Event'} size="lg">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Event Title *</label>
          <input
            type="text"
            value={value.title}
            onChange={(e) => onChange('title', e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          />
          {errors.title && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.title}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category *</label>
          <select
            value={value.category}
            onChange={(e) => onChange('category', e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          >
            <option value="">Select category</option>
            <option value="mySessions">My Sessions</option>
            <option value="classroomSessions">Classroom Session</option>
            <option value="tutorSessions">Tutor Session</option>
            <option value="reminders">Reminder</option>
          </select>
          {errors.category && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.category}</p>}
        </div>

        <div className={`grid grid-cols-1 ${isReminder ? '' : 'sm:grid-cols-3'} gap-3`}>
          <div className={isReminder ? '' : ''}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
            <input
              type="date"
              value={value.date}
              onChange={(e) => onChange('date', e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
            />
            {errors.date && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.date}</p>}
            {isReminder && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Reminders will notify you at the start of the selected day.</p>
            )}
          </div>

          {!isReminder && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Time *</label>
                <CustomTimePicker value={value.startTime} onChange={(next) => onChange('startTime', next)} />
                {errors.startTime && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.startTime}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Time *</label>
                <CustomTimePicker value={value.endTime} onChange={(next) => onChange('endTime', next)} />
                {errors.endTime && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.endTime}</p>}
              </div>
            </>
          )}
        </div>

        {!isReminder && <p className="text-xs text-gray-500 dark:text-gray-400">Duration: {humanDuration(durationMinutes)}</p>}

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
          <textarea
            rows={3}
            maxLength={300}
            value={value.description}
            onChange={(e) => onChange('description', e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm resize-none"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{value.description.length}/300</p>
        </div>

        <div>
          <UserParticipantSelector
            currentUser={currentUser}
            participants={value.participants}
            query={participantInput}
            onQueryChange={onParticipantInput}
            onAdd={onAddParticipant}
            onRemove={onRemoveParticipant}
          />
        </div>

        {!isReminder && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reminder</label>
              <select
                value={value.reminder}
                onChange={(e) => onChange('reminder', e.target.value)}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
              >
                {REMINDER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Repeat</label>
              <select
                value={value.repeat}
                onChange={(e) => onChange('repeat', e.target.value)}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>
        )}

        {!isReminder && value.repeat === 'weekly' && (
          <div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Repeat on days</p>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-xs">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, index) => (
                <label key={label} className="inline-flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={value.weeklyDays.includes(index)}
                    onChange={() => {
                      if (value.weeklyDays.includes(index)) {
                        onChange('weeklyDays', value.weeklyDays.filter((d) => d !== index))
                      } else {
                        onChange('weeklyDays', [...value.weeklyDays, index])
                      }
                    }}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        )}

        {!isReminder && value.repeat === 'monthly' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Day of month</label>
            <input
              type="number"
              min="1"
              max="31"
              value={value.monthlyDay}
              onChange={(e) => onChange('monthlyDay', Number(e.target.value))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
            />
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" onClick={onSave}>Save Event</Button>
        </div>
      </div>
    </Modal>
  )
}
export function SessionsPage() {
  const { currentUser } = useAuth()
  const today = new Date()
  const [calendarEvents, setCalendarEvents] = useState([])
  const events = calendarEvents
  const [view, setView] = useState('month')
  const [currentMonth, setCurrentMonth] = useState(today.getMonth())
  const [currentYear, setCurrentYear] = useState(today.getFullYear())
  const [selectedDate, setSelectedDate] = useState(today)
  const [viewDate, setViewDate] = useState(today)
  const [miniDate, setMiniDate] = useState(today)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formMode, setFormMode] = useState('create')
  const [editingEvent, setEditingEvent] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [formErrors, setFormErrors] = useState({})
  const [participantInput, setParticipantInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [focusedDateKey, setFocusedDateKey] = useState('')

  const [detailEvent, setDetailEvent] = useState(null)
  const [filterOpen, setFilterOpen] = useState(false)
  const [monthPickerOpen, setMonthPickerOpen] = useState(false)
  const [monthPickerMonth, setMonthPickerMonth] = useState(today.getMonth())
  const [monthPickerYear, setMonthPickerYear] = useState(today.getFullYear())

  const [showMoreDate, setShowMoreDate] = useState(null)
  const [categoryVisibility, setCategoryVisibility] = useState({
    mySessions: true,
    classroomSessions: true,
    tutorSessions: true,
    reminders: true,
    tasks: true,
  })
  const [filterCategoryState, setFilterCategoryState] = useState({
    mySessions: true,
    classroomSessions: true,
    tutorSessions: true,
    reminders: true,
  })
  const [filterStatusState, setFilterStatusState] = useState({
    upcoming: true,
    completed: true,
    cancelled: true,
  })

  const [now, setNow] = useState(new Date())
  const [dragState, setDragState] = useState(null)
  const dragRef = useRef(null)

  useEffect(() => {
    const refresh = async () => {
      const fromApi = await loadEventsFromApi(currentUser?.id)
      if (Array.isArray(fromApi)) {
        setCalendarEvents(mergeEventSources(fromApi, loadEvents(), currentUser?.id))
      } else {
        setCalendarEvents(loadEvents())
      }
    }

    refresh()
    const visibility = safeParse(STORAGE_KEYS.calendarVisibility, null)
    if (visibility && typeof visibility === 'object') {
      setCategoryVisibility((prev) => ({ ...prev, ...visibility }))
    }
    if (window.innerWidth < 768) setView('day')
  }, [currentUser?.id])

  useEffect(() => {
    const handleStorageChange = async () => {
      const fromApi = await loadEventsFromApi(currentUser?.id)
      if (Array.isArray(fromApi)) {
        setCalendarEvents(mergeEventSources(fromApi, loadEvents(), currentUser?.id))
      } else {
        setCalendarEvents(loadEvents())
      }
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('focus', handleStorageChange)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('focus', handleStorageChange)
    }
  }, [currentUser?.id])

  useEffect(() => {
    setCurrentMonth(viewDate.getMonth())
    setCurrentYear(viewDate.getFullYear())
  }, [viewDate])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.calendarVisibility, JSON.stringify(categoryVisibility))
  }, [categoryVisibility])

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const onMouseUp = () => {
      if (!dragRef.current) return
      const { date, startMin, endMin } = dragRef.current
      const minStart = Math.min(startMin, endMin)
      const maxEnd = Math.max(startMin, endMin) + SLOT_MINUTES
      setDragState(null)
      dragRef.current = null
      openCreateModal({ date, startTime: minutesToTime(minStart), endTime: minutesToTime(maxEnd) })
    }
    window.addEventListener('mouseup', onMouseUp)
    return () => window.removeEventListener('mouseup', onMouseUp)
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      const key = event.key.toLowerCase()
      if (key === 't') goToday()
      else if (key === 'm') setView('month')
      else if (key === 'w') setView('week')
      else if (key === 'd') setView('day')
      else if (key === 'n') openCreateModal({ date: dateKey(new Date()), startTime: '09:00 AM', endTime: '10:00 AM' })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const runtimeStatus = normalizeStatus(event.status, event)
      if (runtimeStatus === 'completed' && !categoryVisibility.tasks) return false
      return categoryVisibility[event.category] && filterCategoryState[event.category] && filterStatusState[runtimeStatus]
    })
  }, [events, categoryVisibility, filterCategoryState, filterStatusState])

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []

    const matchParticipant = (participants) => {
      if (!Array.isArray(participants)) return false
      return participants.some((item) => {
        if (typeof item === 'string') return item.toLowerCase().includes(q)
        return String(item?.name || '').toLowerCase().includes(q)
      })
    }

    const matched = events.filter((event) => {
      const title = String(event.title || '').toLowerCase()
      const desc = String(event.description || '').toLowerCase()
      const categoryLabel = String(CATEGORY_CONFIG[normalizeCategory(event.category)]?.label || '').toLowerCase()
      return title.includes(q) || desc.includes(q) || categoryLabel.includes(q) || matchParticipant(event.participants)
    })

    return matched
      .sort((a, b) => {
        const aDate = parseDateKey(a.date).getTime() + parseTimeToMinutes(a.startTime) * 60000
        const bDate = parseDateKey(b.date).getTime() + parseTimeToMinutes(b.startTime) * 60000
        return aDate - bDate
      })
      .slice(0, 12)
  }, [events, searchQuery])

  const filteredByDate = useMemo(() => {
    return filteredEvents.reduce((acc, event) => {
      if (!acc[event.date]) acc[event.date] = []
      acc[event.date].push(event)
      return acc
    }, {})
  }, [filteredEvents])

  const periodLabel = useMemo(() => getPeriodLabel(view, viewDate), [view, viewDate])

  const weekDays = useMemo(() => {
    if (view === 'day') return [selectedDate]
    if (view === 'workWeek') {
      const start = startOfWorkWeek(viewDate)
      return Array.from({ length: 5 }, (_, i) => {
        const d = new Date(start)
        d.setDate(start.getDate() + i)
        return d
      })
    }
    const start = startOfWeek(viewDate)
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      return d
    })
  }, [view, selectedDate, viewDate])

  const monthGrid = useMemo(() => buildMonthGrid(viewDate), [viewDate])
  const miniGrid = useMemo(() => buildMonthGrid(miniDate), [miniDate])
  const refreshEvents = async () => {
    const fromApi = await loadEventsFromApi(currentUser?.id)
    if (Array.isArray(fromApi)) {
      setCalendarEvents(mergeEventSources(fromApi, loadEvents(), currentUser?.id))
    } else {
      setCalendarEvents(loadEvents())
    }
  }

  const openCreateModal = ({ date, startTime = '09:00 AM', endTime = '10:00 AM' }) => {
    const parsedDate = parseDateKey(date)
    setSelectedDate(parsedDate)
    setViewDate(parsedDate)
    setFormMode('create')
    setEditingEvent(null)
    setFormErrors({})
    setParticipantInput('')
    setFormData({
      ...emptyForm,
      date,
      startTime: normalizeTimeDisplay(startTime, '09:00 AM'),
      endTime: normalizeTimeDisplay(endTime, '10:00 AM'),
      monthlyDay: parsedDate.getDate(),
    })
    setIsFormOpen(true)
  }

  const openEditModal = (event) => {
    setFormMode('edit')
    setEditingEvent(event)
    setFormErrors({})
    setParticipantInput('')
    setFormData({
      title: event.title,
      category: event.category,
      date: event.date,
      startTime: normalizeTimeDisplay(event.startTime, '09:00 AM'),
      endTime: normalizeTimeDisplay(event.endTime, '10:00 AM'),
      description: event.description || '',
      participants: Array.isArray(event.participants)
        ? event.participants.map((p) => (typeof p === 'string' ? { id: `legacy_${p}`, name: p, role: 'student' } : p))
        : [],
      reminder: event.reminder || 'none',
      repeat: event.repeat || 'none',
      weeklyDays: Array.isArray(event.weeklyDays) ? event.weeklyDays : [],
      monthlyDay: event.monthlyDay || parseDateKey(event.date).getDate(),
    })
    setIsFormOpen(true)
  }

  const validateForm = () => {
    const nextErrors = {}
    const title = formData.title.trim()
    if (title.length < 3 || title.length > 100) nextErrors.title = 'Please enter an event title (min 3 characters)'
    if (!formData.category) nextErrors.category = 'Please select a category'

    if (!formData.date) nextErrors.date = 'Please select a future date'
    else if (formMode === 'create') {
      const today = new Date(); today.setHours(0, 0, 0, 0)
      const picked = parseDateKey(formData.date); picked.setHours(0, 0, 0, 0)
      if (picked < today) nextErrors.date = 'Please select a future date'
    }

    const isReminder = normalizeCategory(formData.category) === 'reminders'

    if (!isReminder) {
      if (!formData.startTime) nextErrors.startTime = 'Please select a start time'
      if (!formData.endTime) nextErrors.endTime = 'Please select an end time'
      if (formData.startTime && formData.endTime) {
        const startMin = parseTimeToMinutes(formData.startTime)
        const endMin = parseTimeToMinutes(formData.endTime)
        if (endMin <= startMin) nextErrors.endTime = 'End time must be after start time'
      }
    }

    if ((formData.description || '').length > 300) nextErrors.description = 'Description must be 300 characters or less'

    setFormErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const saveEvent = () => {
    if (!validateForm()) return
    const isReminder = normalizeCategory(formData.category) === 'reminders'
    const startTime = isReminder ? '12:00 AM' : formData.startTime
    const endTime = isReminder ? '12:05 AM' : formData.endTime
    const duration = isReminder ? 0 : parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime)
    const isEditing = formMode === 'edit' && editingEvent
    const eventId = isEditing ? editingEvent.id : Date.now().toString()
    const eventRecord = {
      id: eventId,
      userId: isEditing ? editingEvent.userId || currentUser?.id || 'all' : currentUser?.id || 'all',
      title: formData.title.trim(),
      category: formData.category,
      date: formData.date,
      startTime,
      endTime,
      duration,
      description: formData.description.trim(),
      participants: formData.participants,
      reminder: formData.reminder,
      repeat: formData.repeat,
      weeklyDays: formData.weeklyDays,
      monthlyDay: formData.monthlyDay,
      status: isEditing && editingEvent.status === 'cancelled' ? 'cancelled' : 'upcoming',
      createdBy: currentUser?.fullName || currentUser?.name || 'User',
      createdAt: isEditing ? editingEvent.createdAt || new Date().toISOString() : new Date().toISOString(),
    }

    saveRecord(eventRecord)

    const creatorName = currentUser?.fullName || currentUser?.name || 'Someone'
    const participantIds = formData.participants
      .map((p) => p?.id?.toString())
      .filter((id) => id && id !== currentUser?.id?.toString())
    const uniqueParticipantIds = [...new Set(participantIds)]

    if (uniqueParticipantIds.length > 0) {
      const message = isReminder
        ? `${creatorName} added you to a reminder: '${eventRecord.title}' on ${eventRecord.date}`
        : `${creatorName} added you to a study session '${eventRecord.title}' on ${eventRecord.date} at ${eventRecord.startTime}`

      addNotificationToUsers(
        uniqueParticipantIds,
        'You were added to an event',
        message,
        'event_invite',
        '/sessions',
      )

      uniqueParticipantIds.forEach((uid) => {
        saveRecord({
          ...eventRecord,
          id: `${eventId}_invite_${uid}`,
          userId: uid,
          sourceType: 'calendarEvents',
        })
      })
    }

    refreshEvents()
    setIsFormOpen(false)
    setEditingEvent(null)
    showToast('Event saved successfully!', 'success')
  }

  const goToday = () => {
    const today = new Date()
    setSelectedDate(today)
    setViewDate(today)
    setMiniDate(today)
    setMonthPickerOpen(false)
  }

  const goPrev = () => {
    const next = new Date(viewDate)
    if (view === 'month') next.setMonth(next.getMonth() - 1)
    else if (view === 'week' || view === 'workWeek') next.setDate(next.getDate() - 7)
    else next.setDate(next.getDate() - 1)
    setViewDate(next)
    if (view === 'day') setSelectedDate(next)
  }

  const goNext = () => {
    const next = new Date(viewDate)
    if (view === 'month') next.setMonth(next.getMonth() + 1)
    else if (view === 'week' || view === 'workWeek') next.setDate(next.getDate() + 7)
    else next.setDate(next.getDate() + 1)
    setViewDate(next)
    if (view === 'day') setSelectedDate(next)
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      showToast('Calendar link copied to clipboard!', 'success')
    } catch {
      showToast('Could not copy link.', 'error')
    }
  }

  const handleDeleteEvent = (event) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return
    deleteRecord(event.id, isExternalEventId(event.id))
    refreshEvents()
    setDetailEvent(null)
    showToast('Event deleted', 'success')
  }

  const handleCancelEvent = (event) => {
    if (!window.confirm('Are you sure you want to cancel this event?')) return
    saveRecord({ ...event, status: 'cancelled', category: normalizeCategory(event.category) })
    refreshEvents()
    setDetailEvent((prev) => (prev ? { ...prev, status: 'cancelled' } : prev))
    showToast('Event cancelled', 'success')
  }

  const setReminderForEvent = (event, value) => {
    saveRecord({ ...event, reminder: value })
    refreshEvents()
    setDetailEvent((prev) => (prev ? { ...prev, reminder: value } : prev))
    showToast(`Reminder set for ${event.title}`, 'success')
  }

  const toggleEventCompletion = (event, checked) => {
    saveRecord({ ...event, status: checked ? 'completed' : 'upcoming' })
    refreshEvents()
    setDetailEvent((prev) => (prev ? { ...prev, status: checked ? 'completed' : 'upcoming' } : prev))
    showToast(checked ? 'Event marked as complete' : 'Event marked as incomplete', 'success')
  }

  const renderMiniDots = (day) => {
    const list = filteredByDate[dateKey(day)] || []
    const uniqueCategories = [...new Set(list.map((event) => event.category))].slice(0, 3)
    if (uniqueCategories.length === 0) return null
    return (
      <div className="mt-1 flex items-center justify-center gap-1">
        {uniqueCategories.map((category) => (
          <span key={category} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: CATEGORY_CONFIG[category].color }} />
        ))}
      </div>
    )
  }

  const beginDragSelection = (day, minute) => {
    const current = { date: dateKey(day), startMin: minute, endMin: minute }
    dragRef.current = current
    setDragState(current)
  }

  const updateDragSelection = (day, minute) => {
    if (!dragRef.current) return
    if (dragRef.current.date !== dateKey(day)) return
    const next = { ...dragRef.current, endMin: minute }
    dragRef.current = next
    setDragState(next)
  }

  const timeLabels = useMemo(() => {
    const labels = []
    for (let minute = START_MINUTES; minute <= END_MINUTES; minute += SLOT_MINUTES) {
      const hour = Math.floor(minute / 60)
      const mins = minute % 60
      const suffix = hour >= 12 ? 'PM' : 'AM'
      const hour12 = hour % 12 || 12
      labels.push({ minute, label: `${hour12}:${pad(mins)} ${suffix}` })
    }
    return labels
  }, [])
  const renderMonthView = () => (
    <div className="overflow-x-auto">
      <div className="min-w-[760px]">
        <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="py-2 text-center text-sm font-semibold text-gray-600 dark:text-gray-400">{day}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px bg-gray-200 dark:bg-gray-700">
          {monthGrid.map((day) => {
            const dayKeyText = dateKey(day)
            const isCurrentMonth = day.getMonth() === viewDate.getMonth()
            const isTodayCell = isSameDay(day, new Date())
            const isSelected = isSameDay(day, selectedDate)
            const isFocused = focusedDateKey === dayKeyText
            const dayEvents = (filteredByDate[dayKeyText] || []).sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime))
            const visibleEvents = dayEvents.slice(0, 3)
            const hiddenCount = Math.max(0, dayEvents.length - visibleEvents.length)

            return (
              <div
                key={dayKeyText}
                onClick={() => openCreateModal({ date: dayKeyText, startTime: '09:00 AM', endTime: '10:00 AM' })}
                className={`min-h-[132px] bg-white dark:bg-gray-800 p-2 cursor-pointer ${isTodayCell ? 'bg-blue-50 dark:bg-blue-900/10' : ''} ${isSelected ? 'ring-2 ring-primary-500 ring-inset' : ''} ${isFocused ? 'ring-2 ring-amber-400 ring-inset' : ''}`}
              >
                <div className="flex items-start justify-between">
                  <span className={`text-sm font-medium ${isCurrentMonth ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-gray-500'}`}>
                    {day.getDate()}
                  </span>
                </div>

                <div className="mt-2 space-y-1">
                  {visibleEvents.map((event) => {
                    const isCancelled = normalizeStatus(event.status, event) === 'cancelled'
                    const isCompleted = normalizeStatus(event.status, event) === 'completed'
                    return (
                      <button
                        key={event.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          setDetailEvent(event)
                        }}
                        className="w-full rounded px-2 py-1 text-left text-xs text-white truncate"
                        style={{
                          backgroundColor: isCancelled ? '#6b7280' : CATEGORY_CONFIG[event.category]?.color,
                          textDecoration: isCancelled || isCompleted ? 'line-through' : 'none',
                          opacity: isCompleted ? 0.6 : 1,
                        }}
                        title={event.title}
                      >
                        {event.title}
                      </button>
                    )
                  })}

                  {hiddenCount > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setShowMoreDate(dayKeyText)
                      }}
                      className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                    >
                      +{hiddenCount} more
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )

  const renderTimeGridView = () => {
    const gridHeight = (END_MINUTES - START_MINUTES) * PX_PER_MINUTE

    return (
      <div className="overflow-x-auto">
        <div className="min-w-[860px]">
          <div className="grid" style={{ gridTemplateColumns: `80px repeat(${weekDays.length}, minmax(160px, 1fr))` }}>
            <div className="border-r border-gray-200 dark:border-gray-700" />
            {weekDays.map((day) => {
              const todayCell = isSameDay(day, new Date())
              const selectedCell = isSameDay(day, selectedDate)
              return (
                <button
                  key={dateKey(day)}
                  onClick={() => {
                    setSelectedDate(day)
                    if (view === 'day') setViewDate(day)
                  }}
                  className={`border-b border-r border-gray-200 dark:border-gray-700 px-2 py-3 text-left ${selectedCell ? 'bg-primary-50 dark:bg-primary-900/20' : 'bg-white dark:bg-gray-800'}`}
                >
                  <div className="text-xs text-gray-500 dark:text-gray-400">{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                  <div className={`text-sm font-semibold ${todayCell ? 'text-primary-600 dark:text-primary-400' : 'text-gray-900 dark:text-white'}`}>
                    {day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </div>
                </button>
              )
            })}

            <div className="relative border-r border-gray-200 dark:border-gray-700">
              {timeLabels.map((slot) => (
                <div key={slot.minute} className="absolute left-0 right-0 text-xs text-gray-500 dark:text-gray-400 -mt-2 pr-2 text-right" style={{ top: (slot.minute - START_MINUTES) * PX_PER_MINUTE }}>
                  {slot.label}
                </div>
              ))}
            </div>

            {weekDays.map((day) => {
              const dayKeyText = dateKey(day)
              const dayEvents = (filteredByDate[dayKeyText] || []).sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime))
              const positioned = buildDayLayout(dayEvents)
              const nowInDay = isSameDay(day, now)
              const nowMinute = now.getHours() * 60 + now.getMinutes()
              const showNowLine = nowInDay && nowMinute >= START_MINUTES && nowMinute <= END_MINUTES

              return (
                <div key={dayKeyText} className="relative border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800" style={{ height: gridHeight }}>
                  {timeLabels.map((slot) => {
                    const isSelectedDrag =
                      dragState &&
                      dragState.date === dayKeyText &&
                      slot.minute >= Math.min(dragState.startMin, dragState.endMin) &&
                      slot.minute <= Math.max(dragState.startMin, dragState.endMin)

                    return (
                      <div
                        key={`${dayKeyText}-${slot.minute}`}
                        className={`absolute left-0 right-0 border-t border-gray-100 dark:border-gray-700/60 ${isSelectedDrag ? 'bg-primary-100/70 dark:bg-primary-900/30' : ''}`}
                        style={{ top: (slot.minute - START_MINUTES) * PX_PER_MINUTE, height: SLOT_MINUTES * PX_PER_MINUTE }}
                        onMouseDown={() => beginDragSelection(day, slot.minute)}
                        onMouseEnter={() => updateDragSelection(day, slot.minute)}
                        onDoubleClick={() => openCreateModal({ date: dayKeyText, startTime: minutesToTime(slot.minute), endTime: minutesToTime(slot.minute + SLOT_MINUTES) })}
                      />
                    )
                  })}

                  {showNowLine && (
                    <div className="absolute left-0 right-0 h-0.5 bg-red-500 z-20" style={{ top: (nowMinute - START_MINUTES) * PX_PER_MINUTE }} />
                  )}

                  {positioned.map((item) => {
                    const top = (item.start - START_MINUTES) * PX_PER_MINUTE
                    const height = Math.max(22, (item.end - item.start) * PX_PER_MINUTE)
                    const runtimeStatus = normalizeStatus(item.event.status, item.event)
                    const isCompleted = runtimeStatus === 'completed'
                    return (
                      <button
                        key={item.event.id}
                        onClick={() => setDetailEvent(item.event)}
                        className="absolute z-30 rounded-md px-2 py-1 text-left text-xs text-white overflow-hidden"
                        style={{
                          top,
                          height,
                          left: `calc(${(item.col / item.colCount) * 100}% + 3px)`,
                          width: `calc(${100 / item.colCount}% - 6px)`,
                          backgroundColor: runtimeStatus === 'cancelled' ? '#6b7280' : CATEGORY_CONFIG[item.event.category].color,
                          textDecoration: runtimeStatus === 'cancelled' || isCompleted ? 'line-through' : 'none',
                          opacity: isCompleted ? 0.6 : 1,
                        }}
                      >
                        <div className="font-medium truncate">{item.event.title}</div>
                        <div className="truncate">{item.event.startTime} - {item.event.endTime}</div>
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  const detailStatus = detailEvent ? normalizeStatus(detailEvent.status, detailEvent) : 'upcoming'

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">Sessions</h1>
        </div>
      </div>

      <div className="relative max-w-2xl">
        <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            setSearchOpen(true)
          }}
          onFocus={() => setSearchOpen(true)}
          placeholder="Search events by title, description, category, or participants..."
          className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 pl-9 pr-3 py-2 text-sm"
        />
        {searchOpen && searchQuery.trim() && (
          <div className="absolute mt-2 w-full max-h-80 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg z-30">
            {searchResults.length === 0 ? (
              <p className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">No matching events found.</p>
            ) : (
              searchResults.map((event) => {
                const runtimeStatus = normalizeStatus(event.status, event)
                const isPast = isPastEvent(event)
                const isCompleted = String(event.status || '').toLowerCase() === 'completed'
                return (
                  <button
                    key={`search-${event.id}`}
                    className="w-full text-left px-3 py-2 border-b border-gray-100 dark:border-gray-800 last:border-b-0 hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => {
                      const target = parseDateKey(event.date)
                      setSelectedDate(target)
                      setViewDate(target)
                      setMiniDate(target)
                      setFocusedDateKey(event.date)
                      setView('day')
                      setDetailEvent(event)
                      setSearchOpen(false)
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className={`font-medium text-sm ${isCompleted ? 'line-through text-gray-500' : 'text-gray-900 dark:text-white'}`}>
                        {event.title}
                      </p>
                      <div className="flex items-center gap-1">
                        <Badge variant="secondary" size="sm">{CATEGORY_CONFIG[normalizeCategory(event.category)]?.label || 'Event'}</Badge>
                        {isPast && <Badge variant="warning" size="sm">Past</Badge>}
                        {isCompleted && <Badge variant="success" size="sm">✓</Badge>}
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{displayDateTime(event)}</p>
                  </button>
                )
              })
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
        <aside className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 h-fit">
          <div className="flex items-center justify-between mb-2">
            <button className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => setMiniDate(new Date(miniDate.getFullYear(), miniDate.getMonth() - 1, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              {miniDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h3>
            <button className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => setMiniDate(new Date(miniDate.getFullYear(), miniDate.getMonth() + 1, 1))}>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-[10px] font-semibold text-center text-gray-500 dark:text-gray-400 mb-1">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((item, idx) => (
              <span key={`${item}-${idx}`}>{item}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {miniGrid.map((day) => {
              const todayCell = isSameDay(day, new Date())
              const selectedCell = isSameDay(day, selectedDate)
              const currentMonth = day.getMonth() === miniDate.getMonth()
              const isFocused = focusedDateKey === dateKey(day)

              return (
                <button
                  key={`mini-${dateKey(day)}`}
                  onClick={() => {
                    setSelectedDate(day)
                    setViewDate(day)
                  }}
                  className={`h-8 rounded-full text-xs ${!currentMonth ? 'text-gray-400 dark:text-gray-600' : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'} ${todayCell ? 'ring-2 ring-primary-500' : ''} ${selectedCell ? 'bg-primary-600 text-white hover:bg-primary-700' : ''} ${isFocused ? 'ring-2 ring-amber-400' : ''}`}
                >
                  {day.getDate()}
                  {renderMiniDots(day)}
                </button>
              )
            })}
          </div>

          <div className="mt-5">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">My Calendars</h4>
            <div className="space-y-2">
              {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
                <label key={key} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={categoryVisibility[key]}
                      onChange={(e) => setCategoryVisibility((prev) => ({ ...prev, [key]: e.target.checked }))}
                    />
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: config.color }} />
                    <span className="text-gray-700 dark:text-gray-300">{config.label}</span>
                  </div>
                </label>
              ))}
              <label className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={categoryVisibility.tasks}
                    onChange={(e) => setCategoryVisibility((prev) => ({ ...prev, tasks: e.target.checked }))}
                  />
                  <span className="h-2.5 w-2.5 rounded-full bg-gray-500" />
                  <span className="text-gray-700 dark:text-gray-300">Tasks</span>
                </div>
              </label>
            </div>
          </div>
        </aside>
        <section className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 justify-between mb-4">
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => openCreateModal({ date: dateKey(selectedDate), startTime: '09:00 AM', endTime: '10:00 AM' })}>
              New Event
            </Button>

            <div className="flex items-center gap-2 relative">
              <Button size="sm" variant="secondary" onClick={goToday}>Today</Button>
              <button className="p-2 rounded border border-gray-300 dark:border-gray-700" onClick={goPrev}><ChevronLeft className="h-4 w-4" /></button>
              <button className="p-2 rounded border border-gray-300 dark:border-gray-700" onClick={goNext}><ChevronRight className="h-4 w-4" /></button>

              <button
                className="px-3 py-2 rounded border border-gray-300 dark:border-gray-700 text-sm font-semibold text-gray-800 dark:text-gray-200"
                onClick={() => setMonthPickerOpen((prev) => !prev)}
              >
                {periodLabel}
              </button>

              {monthPickerOpen && (
                <div className="absolute top-11 left-0 z-30 w-72 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 shadow-lg">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={monthPickerMonth}
                      onChange={(e) => setMonthPickerMonth(Number(e.target.value))}
                      className="rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1 text-sm"
                    >
                      {Array.from({ length: 12 }, (_, i) => new Date(new Date().getFullYear(), i, 1).toLocaleDateString('en-US', { month: 'long' })).map((label, idx) => (
                        <option key={label} value={idx}>{label}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={monthPickerYear}
                      onChange={(e) => setMonthPickerYear(Number(e.target.value))}
                      className="rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1 text-sm"
                    />
                  </div>
                  <Button
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => {
                      const nextDate = new Date(monthPickerYear, monthPickerMonth, 1)
                      setViewDate(nextDate)
                      setMiniDate(nextDate)
                      setSelectedDate(nextDate)
                      setMonthPickerOpen(false)
                    }}
                  >
                    Go to month
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-lg border border-gray-300 dark:border-gray-700 overflow-hidden">
                {VIEWS.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setView(item.key)}
                    className={`px-3 py-2 text-xs sm:text-sm ${view === item.key ? 'bg-primary-600 text-white' : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300'}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <button className="p-2 rounded border border-gray-300 dark:border-gray-700" onClick={() => setFilterOpen((prev) => !prev)}>
                  <Filter className="h-4 w-4" />
                </button>
                {filterOpen && (
                  <div className="absolute right-0 top-11 z-30 w-72 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 shadow-lg space-y-3">
                    <div>
                      <p className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 mb-2">Filter by category</p>
                      <div className="space-y-1">
                        {Object.entries(CATEGORY_CONFIG).map(([key, value]) => (
                          <label key={key} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <input
                              type="checkbox"
                              checked={filterCategoryState[key]}
                              onChange={(e) => setFilterCategoryState((prev) => ({ ...prev, [key]: e.target.checked }))}
                            />
                            {value.label}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 mb-2">Filter by status</p>
                      <div className="space-y-1">
                        {STATUS_OPTIONS.map((item) => (
                          <label key={item.key} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <input
                              type="checkbox"
                              checked={filterStatusState[item.key]}
                              onChange={(e) => setFilterStatusState((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                            />
                            {item.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button className="p-2 rounded border border-gray-300 dark:border-gray-700" onClick={handleShare} title="Share">
                <Share2 className="h-4 w-4" />
              </button>
              <button className="p-2 rounded border border-gray-300 dark:border-gray-700" onClick={() => window.print()} title="Print">
                <Printer className="h-4 w-4" />
              </button>

              <div className="relative group">
                <button className="p-2 rounded border border-gray-300 dark:border-gray-700" aria-label="Keyboard shortcuts">
                  <HelpCircle className="h-4 w-4" />
                </button>
                <div className="pointer-events-none invisible group-hover:visible opacity-0 group-hover:opacity-100 transition absolute right-0 top-11 z-40 w-52 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 text-xs shadow-lg">
                  <p className="font-semibold mb-2">Keyboard Shortcuts</p>
                  <p>T = Go to Today</p>
                  <p>M = Month view</p>
                  <p>W = Week view</p>
                  <p>D = Day view</p>
                  <p>N = New Event</p>
                </div>
              </div>
            </div>
          </div>

          {view === 'month' ? renderMonthView() : renderTimeGridView()}
        </section>
      </div>

      <EventFormModal
        isOpen={isFormOpen}
        mode={formMode}
        value={formData}
        errors={formErrors}
        participantInput={participantInput}
        onParticipantInput={setParticipantInput}
        onChange={(key, val) => setFormData((prev) => ({ ...prev, [key]: val }))}
        onAddParticipant={(participant) => {
          if (!participant?.id) return
          if (participant.id?.toString() === currentUser?.id?.toString()) {
            setParticipantInput('')
            return
          }
          setFormData((prev) => {
            if (prev.participants.some((p) => p.id?.toString() === participant.id?.toString())) return prev
            return { ...prev, participants: [...prev.participants, participant] }
          })
          setParticipantInput('')
        }}
        onRemoveParticipant={(id) => setFormData((prev) => ({
          ...prev,
          participants: prev.participants.filter((p) => p.id?.toString() !== id?.toString()),
        }))}
        currentUser={currentUser}
        onClose={() => {
          setIsFormOpen(false)
          setEditingEvent(null)
        }}
        onSave={saveEvent}
      />

      <Modal
        isOpen={!!showMoreDate}
        onClose={() => setShowMoreDate(null)}
        title={showMoreDate ? parseDateKey(showMoreDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Events'}
      >
        <div className="space-y-2">
          {(showMoreDate ? filteredByDate[showMoreDate] || [] : []).map((event) => (
            <button
              key={`more-${event.id}`}
              className="w-full text-left rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2"
              onClick={() => {
                setDetailEvent(event)
                setShowMoreDate(null)
              }}
            >
              <p className="text-sm font-medium text-gray-900 dark:text-white">{event.title}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{event.startTime} - {event.endTime}</p>
            </button>
          ))}
        </div>
      </Modal>

      <AnimatePresence>
        {detailEvent && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 z-40"
              onClick={() => setDetailEvent(null)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 24, stiffness: 220 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 z-50 p-5 overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className={`text-2xl font-bold ${detailStatus === 'cancelled' || detailStatus === 'completed' ? 'line-through text-gray-500' : 'text-gray-900 dark:text-white'}`}>
                    {detailEvent.title}
                  </h2>
                  <div className="mt-2">
                    <span
                      className="inline-flex items-center rounded-full px-2 py-1 text-xs text-white"
                      style={{ backgroundColor: CATEGORY_CONFIG[detailEvent.category]?.color }}
                    >
                      {CATEGORY_CONFIG[detailEvent.category]?.label}
                    </span>
                  </div>
                </div>
                <button onClick={() => setDetailEvent(null)} className="p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <button
                className="mt-4 inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300"
                onClick={() => toggleEventCompletion(detailEvent, detailStatus !== 'completed')}
              >
                <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${detailStatus === 'completed' ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-400 text-transparent'}`}>
                  <Check className="h-3 w-3" />
                </span>
                Mark as Complete
              </button>

              <div className="mt-5 space-y-3 text-sm text-gray-700 dark:text-gray-300">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4" />
                  <span>{parseDateKey(detailEvent.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
                </div>
                {normalizeCategory(detailEvent.category) !== 'reminders' && (
                  <>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span>{detailEvent.startTime} - {detailEvent.endTime}</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Duration: {humanDuration(detailEvent.duration)}</div>
                  </>
                )}

                {detailEvent.description && <p>{detailEvent.description}</p>}

                {detailEvent.participants?.length > 0 && (
                  <div className="flex items-start gap-2">
                    <Users className="h-4 w-4 mt-0.5" />
                    <span>
                      {detailEvent.participants
                        .map((p) => (typeof p === 'string' ? p : p.name || p.fullName || p.email || 'Unknown'))
                        .join(', ')}
                    </span>
                  </div>
                )}

                <Badge variant={detailStatus === 'cancelled' ? 'danger' : detailStatus === 'completed' ? 'secondary' : 'success'}>
                  {detailStatus === 'upcoming' ? 'Upcoming' : detailStatus === 'completed' ? 'Completed' : 'Cancelled'}
                </Badge>
              </div>

              <div className="mt-6 space-y-2">
                <Button
                  variant="secondary"
                  className="w-full justify-center"
                  leftIcon={<Edit2 className="h-4 w-4" />}
                  onClick={() => {
                    openEditModal(detailEvent)
                    setDetailEvent(null)
                  }}
                >
                  Edit
                </Button>

                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 mb-1">Set Reminder</label>
                  <select
                    value={detailEvent.reminder || 'none'}
                    onChange={(e) => setReminderForEvent(detailEvent, e.target.value)}
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
                  >
                    <option value="15">15 minutes before</option>
                    <option value="30">30 minutes before</option>
                    <option value="60">1 hour before</option>
                    <option value="1440">1 day before</option>
                  </select>
                </div>

                <Button
                  variant="secondary"
                  className="w-full justify-center"
                  leftIcon={<Ban className="h-4 w-4" />}
                  onClick={() => handleCancelEvent(detailEvent)}
                >
                  Cancel Event
                </Button>

                <Button
                  variant="danger"
                  className="w-full justify-center"
                  leftIcon={<Trash2 className="h-4 w-4" />}
                  onClick={() => handleDeleteEvent(detailEvent)}
                >
                  Delete
                </Button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
