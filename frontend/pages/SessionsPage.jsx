import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ChevronLeft, ChevronRight, Plus, X, Clock, MapPin, AlertCircle,
  Edit2, Trash2, Bell, CheckCircle, Calendar as CalendarIcon, Video, Copy, Check
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { showToast } from '../components/ui/Toast'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../context/AuthContext'

export function SessionsPage() {
  const { currentUser } = useAuth()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [sessions, setSessions] = useState([])
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedSession, setSelectedSession] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showMonthPicker, setShowMonthPicker] = useState(false)
  const [editingSession, setEditingSession] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    meetingLink: '',
  })
  const [formErrors, setFormErrors] = useState({})
  const [pickerMonth, setPickerMonth] = useState(new Date().getMonth())
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear())

  // Load sessions from localStorage on mount
  useEffect(() => {
    loadSessions()
  }, [])

  const loadSessions = () => {
    const stored = localStorage.getItem('tutoringSessions')
    if (stored) {
      setSessions(JSON.parse(stored))
    }
  }

  const saveSessions = (newSessions) => {
    setSessions(newSessions)
    localStorage.setItem('tutoringSessions', JSON.stringify(newSessions))
  }

  // Calendar utility functions
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  const getSessionsForDate = (date) => {
    if (!date) return []
    const dateStr = date.toISOString().split('T')[0]
    return sessions.filter((session) => session.date === dateStr)
  }

  const getSessionStatus = (date, startTime) => {
    const today = new Date()
    const sessionDate = new Date(date)
    const [hours, minutes] = startTime.split(':').map(Number)
    const sessionDateTime = new Date(sessionDate.getFullYear(), sessionDate.getMonth(), sessionDate.getDate(), hours, minutes)
    
    if (sessionDateTime < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
      return 'past'
    } else if (sessionDate.toISOString().split('T')[0] === today.toISOString().split('T')[0]) {
      return 'today'
    } else {
      return 'upcoming'
    }
  }

  const generateCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentDate)
    const firstDay = getFirstDayOfMonth(currentDate)
    const days = []

    for (let i = 0; i < firstDay; i++) {
      days.push(null)
    }

    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i))
    }

    return days
  }

  const calendarDays = generateCalendarDays()
  const monthName = currentDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
  
  const today = new Date()
  const isToday = (date) => {
    return (
      date &&
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    )
  }

  // Navigation handlers
  const handlePreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))
  }

  const handleToday = () => {
    setCurrentDate(new Date())
    setShowMonthPicker(false)
  }

  const handleMonthYearSelect = () => {
    setCurrentDate(new Date(pickerYear, pickerMonth))
    setShowMonthPicker(false)
  }

  // Form validation
  const validateForm = () => {
    const errors = {}
    const urlPattern = /^https?:\/\/.+/i
    
    if (!formData.title.trim()) {
      errors.title = 'Session title is required'
    }
    if (!formData.description.trim()) {
      errors.description = 'Description is required'
    }
    if (!formData.startTime) {
      errors.startTime = 'Start time is required'
    }
    if (!formData.endTime) {
      errors.endTime = 'End time is required'
    }
    
    if (formData.startTime && formData.endTime) {
      const [startH, startM] = formData.startTime.split(':').map(Number)
      const [endH, endM] = formData.endTime.split(':').map(Number)
      const startMins = startH * 60 + startM
      const endMins = endH * 60 + endM
      
      if (endMins <= startMins) {
        errors.endTime = 'End time must be after start time'
      }
    }

    const cleanedMeetingLink = (formData.meetingLink || '').trim()
    if (cleanedMeetingLink) {
      if (cleanedMeetingLink.length > 500 || !urlPattern.test(cleanedMeetingLink)) {
        errors.meetingLink = 'Please enter a valid meeting URL (must start with http:// or https://)'
      }
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Session handlers
  const handleAddSession = (dateToAdd) => {
    setSelectedDate(dateToAdd)
    setEditingSession(null)
    setFormData({ title: '', description: '', startTime: '', endTime: '', meetingLink: '' })
    setFormErrors({})
    setShowAddModal(true)
  }

  const handleEditSession = (session) => {
    setEditingSession(session)
    setFormData({
      title: session.title,
      description: session.description,
      startTime: session.startTime,
      endTime: session.endTime,
      meetingLink: session.meetingLink || '',
    })
    setFormErrors({})
    setShowAddModal(true)
  }

  const handleSaveSession = () => {
    if (!validateForm()) return

    const dateStr = editingSession ? editingSession.date : selectedDate.toISOString().split('T')[0]
    const cleanedMeetingLink = (formData.meetingLink || '').trim()
    
    if (editingSession) {
      // Edit existing session
      const updated = sessions.map(s =>
        s.id === editingSession.id
          ? {
              ...editingSession,
              ...formData,
              meetingLink: cleanedMeetingLink || null,
            }
          : s
      )
      saveSessions(updated)
      showToast(`Session "${formData.title}" updated successfully!`, 'success')
      setSelectedSession(updated.find(s => s.id === editingSession.id))
    } else {
      // Add new session
      const newSession = {
        id: 'session_' + Date.now() + Math.random().toString(36).substr(2, 9),
        date: dateStr,
        title: formData.title,
        description: formData.description,
        startTime: formData.startTime,
        endTime: formData.endTime,
        meetingLink: cleanedMeetingLink || null,
        createdBy: currentUser.id,
      }
      saveSessions([...sessions, newSession])
      showToast(`Session "${formData.title}" added successfully!`, 'success')
    }

    setShowAddModal(false)
    setSelectedDate(null)
    setEditingSession(null)
  }

  const handleDeleteSession = (session) => {
    if (window.confirm(`Are you sure you want to cancel "${session.title}"?`)) {
      const updated = sessions.filter(s => s.id !== session.id)
      saveSessions(updated)
      showToast(`Session "${session.title}" cancelled successfully.`, 'success')
      setSelectedSession(null)
    }
  }

  const handleSetReminder = (session, minutesBefore) => {
    const base = `Reminder set for ${minutesBefore === 60 ? '1 hour' : '24 hours'} before "${session.title}"`
    const message = session.meetingLink ? `${base}. Click to join: ${session.meetingLink}` : base
    showToast(message, 'success')
  }

  const getMeetingPlatform = (meetingLink) => {
    const normalized = (meetingLink || '').toLowerCase()
    if (normalized.includes('zoom')) return 'Zoom'
    if (normalized.includes('teams.microsoft')) return 'Microsoft Teams'
    if (normalized.includes('meet.google')) return 'Google Meet'
    return 'Video Meeting'
  }

  const [copied, setCopied] = useState(false)

  const handleCopyMeetingLink = async (meetingLink) => {
    if (!meetingLink) return
    try {
      await navigator.clipboard.writeText(meetingLink)
      setCopied(true)
      showToast('Meeting link copied!', 'success')
      setTimeout(() => setCopied(false), 1500)
    } catch (error) {
      showToast('Failed to copy meeting link', 'error')
    }
  }

  const getSessionColor = (status) => {
    const colors = {
      upcoming: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700',
      today: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-300 dark:border-green-700',
      past: 'bg-gray-100 dark:bg-gray-700/30 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700',
    }
    return colors[status] || colors.upcoming
  }

  const getSessionBadgeColor = (status) => {
    const colors = {
      upcoming: 'bg-blue-500 text-white',
      today: 'bg-green-500 text-white',
      past: 'bg-gray-500 text-white',
    }
    return colors[status] || colors.upcoming
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">
            Tutoring Sessions
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            View and manage your sessions on the calendar.
          </p>
        </div>
        <Button 
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => handleAddSession(today)}
        >
          Add Session
        </Button>
      </div>

      {/* Calendar */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        {/* Header with Navigation */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setShowMonthPicker(!showMonthPicker)}
            className="text-2xl font-bold text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
          >
            {monthName}
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePreviousMonth}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title="Previous month"
            >
              <ChevronLeft className="h-5 w-5 text-gray-600 dark:text-gray-400" />
            </button>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleToday}
              className="text-xs"
            >
              Today
            </Button>
            <button
              onClick={handleNextMonth}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title="Next month"
            >
              <ChevronRight className="h-5 w-5 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
        </div>

        {/* Month/Year Picker */}
        <AnimatePresence>
          {showMonthPicker && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600"
            >
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
                    Month
                  </label>
                  <select
                    value={pickerMonth}
                    onChange={(e) => setPickerMonth(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    {[
                      'January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December'
                    ].map((month, idx) => (
                      <option key={month} value={idx}>{month}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
                    Year
                  </label>
                  <input
                    type="number"
                    value={pickerYear}
                    onChange={(e) => setPickerYear(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
              </div>
              <button
                onClick={handleMonthYearSelect}
                className="mt-3 w-full px-4 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors"
              >
                Go to Month
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Day Names */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div
              key={day}
              className="text-center text-xs font-bold text-gray-600 dark:text-gray-400 py-3"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-2">
          {calendarDays.map((date, index) => {
            const sessionsForDate = getSessionsForDate(date)
            const isTodayDate = isToday(date)
            const isOtherMonth = !date

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: index * 0.02 }}
                onClick={() => date && handleAddSession(date)}
                className={`min-h-[140px] p-2 rounded-lg border-2 transition-all cursor-pointer ${
                  isOtherMonth
                    ? 'border-transparent bg-gray-50 dark:bg-gray-800/50'
                    : isTodayDate
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20 hover:shadow-lg'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30 hover:border-primary-300 hover:shadow-md'
                }`}
              >
                {date && (
                  <div className="flex flex-col h-full">
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-sm font-bold ${
                          isTodayDate
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {date.getDate()}
                      </span>
                      {isTodayDate && (
                        <span className="text-xs font-semibold text-green-600 dark:text-green-400">
                          Today
                        </span>
                      )}
                    </div>

                    {/* Sessions for this date */}
                    <div className="flex-1 space-y-1 min-w-0">
                      {sessionsForDate.slice(0, 2).map((session) => {
                        const status = getSessionStatus(session.date, session.startTime)
                        return (
                          <button
                            key={session.id}
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedSession(session)
                            }}
                            className={`w-full text-left text-xs p-1.5 rounded border font-medium truncate transition-all hover:shadow ${getSessionColor(status)}`}
                            title={session.title}
                          >
                            {session.startTime} {session.title}
                          </button>
                        )
                      })}
                      
                      {/* Session count badge */}
                      {sessionsForDate.length > 2 && (
                        <div className="flex items-center justify-center">
                          <span className="inline-block px-2 py-1 text-xs font-bold text-white bg-primary-600 rounded-full">
                            +{sessionsForDate.length - 2}
                          </span>
                        </div>
                      )}

                      {/* Add session hint */}
                      {sessionsForDate.length === 0 && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 pt-1">
                          <Plus className="h-3 w-3 inline-block mr-1" />
                          <span>Add session</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-col sm:flex-row gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-green-500" />
          <span className="text-gray-600 dark:text-gray-400">Today</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-blue-500" />
          <span className="text-gray-600 dark:text-gray-400">Upcoming</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gray-500" />
          <span className="text-gray-600 dark:text-gray-400">Past</span>
        </div>
      </div>

      {/* Add/Edit Session Modal */}
      {showAddModal && (
        <Modal
          isOpen={showAddModal}
          onClose={() => {
            setShowAddModal(false)
            setSelectedDate(null)
            setEditingSession(null)
            setFormData({ title: '', description: '', startTime: '', endTime: '', meetingLink: '' })
            setFormErrors({})
          }}
          title={editingSession ? 'Edit Session' : `Add Session - ${selectedDate?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`}
        >
          <div className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                Session Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => {
                  setFormData({ ...formData, title: e.target.value })
                  if (formErrors.title) setFormErrors({ ...formErrors, title: '' })
                }}
                placeholder="e.g., Database Optimization Workshop"
                className={`w-full px-4 py-2 rounded-lg border ${
                  formErrors.title
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors`}
              />
              {formErrors.title && (
                <p className="mt-1 text-sm text-red-500">{formErrors.title}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => {
                  setFormData({ ...formData, description: e.target.value })
                  if (formErrors.description) setFormErrors({ ...formErrors, description: '' })
                }}
                placeholder="Describe the session content and objectives..."
                rows={3}
                className={`w-full px-4 py-2 rounded-lg border ${
                  formErrors.description
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors resize-none`}
              />
              {formErrors.description && (
                <p className="mt-1 text-sm text-red-500">{formErrors.description}</p>
              )}
            </div>

            {/* Time Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                  Start Time *
                </label>
                <input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => {
                    setFormData({ ...formData, startTime: e.target.value })
                    if (formErrors.startTime) setFormErrors({ ...formErrors, startTime: '' })
                  }}
                  className={`w-full px-4 py-2 rounded-lg border ${
                    formErrors.startTime
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                  } bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 transition-colors`}
                />
                {formErrors.startTime && (
                  <p className="mt-1 text-xs text-red-500">{formErrors.startTime}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                  End Time *
                </label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => {
                    setFormData({ ...formData, endTime: e.target.value })
                    if (formErrors.endTime) setFormErrors({ ...formErrors, endTime: '' })
                  }}
                  className={`w-full px-4 py-2 rounded-lg border ${
                    formErrors.endTime
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                  } bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 transition-colors`}
                />
                {formErrors.endTime && (
                  <p className="mt-1 text-xs text-red-500">{formErrors.endTime}</p>
                )}
              </div>
            </div>

            {/* Meeting Link */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                Meeting Link
              </label>
              <input
                type="url"
                value={formData.meetingLink}
                onChange={(e) => {
                  setFormData({ ...formData, meetingLink: e.target.value })
                  if (formErrors.meetingLink) setFormErrors({ ...formErrors, meetingLink: '' })
                }}
                placeholder="https://zoom.us/j/123456789 or https://teams.microsoft.com/..."
                className={`w-full px-4 py-2 rounded-lg border ${
                  formErrors.meetingLink
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors`}
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Add a Zoom, Teams, or Google Meet link for this session (optional)
              </p>
              {formErrors.meetingLink && (
                <p className="mt-1 text-xs text-red-500">{formErrors.meetingLink}</p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowAddModal(false)
                  setSelectedDate(null)
                  setEditingSession(null)
                }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleSaveSession}
              >
                {editingSession ? 'Update Session' : 'Add Session'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Session Detail Modal */}
      {selectedSession && (
        <Modal
          isOpen={!!selectedSession}
          onClose={() => setSelectedSession(null)}
          title="Session Details"
        >
          <div className="space-y-4">
            {/* Status Badge */}
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {selectedSession.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  {new Date(selectedSession.date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <Badge
                variant={getSessionStatus(selectedSession.date, selectedSession.startTime) === 'upcoming' ? 'primary' : getSessionStatus(selectedSession.date, selectedSession.startTime) === 'today' ? 'success' : 'secondary'}
              >
                {getSessionStatus(selectedSession.date, selectedSession.startTime) === 'today' ? '🔔 Today' : getSessionStatus(selectedSession.date, selectedSession.startTime) === 'upcoming' ? '📅 Upcoming' : '✓ Completed'}
              </Badge>
            </div>

            {/* Time Info */}
            <div className="flex items-center gap-3 text-gray-700 dark:text-gray-300">
              <Clock className="h-5 w-5 text-primary-600" />
              <div>
                <p className="font-medium">{selectedSession.startTime} - {selectedSession.endTime}</p>
              </div>
            </div>

            {/* Description */}
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Description</h4>
              <p className="text-gray-600 dark:text-gray-400">{selectedSession.description}</p>
            </div>

            {/* Meeting Details */}
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Meeting Details</h4>
              {selectedSession.meetingLink ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <Video className="h-4 w-4 text-blue-600" />
                    <span>{getMeetingPlatform(selectedSession.meetingLink)}</span>
                  </div>
                  <a
                    href={selectedSession.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-blue-600 hover:text-blue-700 break-all"
                  >
                    {selectedSession.meetingLink}
                  </a>
                  <div className="flex gap-2">
                    <button
                      onClick={() => window.open(selectedSession.meetingLink, '_blank')}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      <Video className="h-4 w-4" />
                      Join Meeting
                    </button>
                    <button
                      onClick={() => handleCopyMeetingLink(selectedSession.meetingLink)}
                      className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 rounded-lg text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                      {copied ? 'Copied' : 'Copy Link'}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  This session does not have a video meeting link yet.
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
              <Button
                variant="secondary"
                leftIcon={<Edit2 className="h-4 w-4" />}
                onClick={() => {
                  handleEditSession(selectedSession)
                  setSelectedSession(null)
                }}
                className="w-full justify-center"
              >
                Edit Session
              </Button>

              {getSessionStatus(selectedSession.date, selectedSession.startTime) === 'upcoming' && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Set Reminder:</p>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Bell className="h-4 w-4" />}
                      onClick={() => {
                        handleSetReminder(selectedSession, 60)
                        setSelectedSession(null)
                      }}
                      className="flex-1"
                    >
                      1 Hour
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Bell className="h-4 w-4" />}
                      onClick={() => {
                        handleSetReminder(selectedSession, 1440)
                        setSelectedSession(null)
                      }}
                      className="flex-1"
                    >
                      1 Day
                    </Button>
                  </div>
                </div>
              )}

              <Button
                variant="danger"
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => {
                  handleDeleteSession(selectedSession)
                }}
                className="w-full justify-center"
              >
                Cancel Session
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
