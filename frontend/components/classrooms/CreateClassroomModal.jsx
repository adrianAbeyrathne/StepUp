import { useState } from 'react'
import { Check, Lock, Unlock, X } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { showToast } from '../ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { createInvitations } from '../../utils/classroomCollaboration'
import { Avatar } from '../ui/Avatar'

function appendNotifications(items) {
  if (!items.length) return
  try {
    const parsed = JSON.parse(localStorage.getItem('notifications') || '[]')
    const existing = Array.isArray(parsed) ? parsed : []
    localStorage.setItem('notifications', JSON.stringify([...items, ...existing]))
  } catch {
    localStorage.setItem('notifications', JSON.stringify(items))
  }
}

function appendCalendarEvents(items) {
  if (!items.length) return
  try {
    const parsed = JSON.parse(localStorage.getItem('calendarEvents') || '[]')
    const existing = Array.isArray(parsed) ? parsed : []
    localStorage.setItem('calendarEvents', JSON.stringify([...items, ...existing]))
  } catch {
    localStorage.setItem('calendarEvents', JSON.stringify(items))
  }
}

const MODULE_OPTIONS = [
  'Programming Fundamentals (IT1001)',
  'Data Structures & Algorithms (IT1002)',
  'Database Management Systems (IT1003)',
  'Web Technologies (IT1004)',
  'Object Oriented Programming (IT2001)',
  'Computer Networks (IT2002)',
  'Software Engineering (IT2003)',
  'Operating Systems (IT2004)',
  'Cybersecurity Fundamentals (IT3001)',
  'Mobile Application Development (IT3002)',
  'Cloud Computing (IT3003)',
  'Artificial Intelligence (IT3004)',
  'Human Computer Interaction (IT3005)',
  'IT Project Management (IT3006)',
]

const initialValues = {
  name: '',
  description: '',
  module: '',
  privacy: 'shared',
  price: 0,
}

function validateName(value) {
  const text = (value || '').trim()
  if (text.length < 3 || text.length > 60) return 'Classroom name must be between 3 and 60 characters'
  if (!/^[A-Za-z0-9\-\s]+$/.test(text)) return 'Classroom name must be between 3 and 60 characters'
  return ''
}

function validateDescription(value) {
  if (!(value || '').trim()) return 'Please enter a description'
  return ''
}

function validateModule(value) {
  if (!(value || '').trim()) return 'Please select a module'
  return ''
}

function validatePrivacy(value) {
  if (!(value || '').trim()) return 'Please select a privacy setting'
  return ''
}

export function CreateClassroomModal({ isOpen, onClose, onSuccess }) {
  const { currentUser } = useAuth()
  const [values, setValues] = useState(initialValues)
  const [tags, setTags] = useState([])
  const [tagInput, setTagInput] = useState('')
  const [tagWarning, setTagWarning] = useState('')
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [inviteSearch, setInviteSearch] = useState('')
  const [selectedInvitees, setSelectedInvitees] = useState([])

  const availableInvitees = (() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('registeredUsers') || '[]')
      const users = Array.isArray(parsed) ? parsed : []
      const currentId = currentUser?.id?.toString()
      return users.filter((user) => {
        const isSelf = currentId && user?.id?.toString() === currentId
        const isStudent = (user?.role || '').toLowerCase() === 'student'
        return !isSelf && isStudent && user?.id
      })
    } catch {
      return []
    }
  })()

  const inviteQuery = inviteSearch.trim().toLowerCase()
  const shouldShowInviteResults = inviteQuery.length > 0

  const filteredInvitees = availableInvitees.filter((user) => {
    if (!shouldShowInviteResults) return false
    if (selectedInvitees.includes(user.id)) return false
    const label = `${user?.fullName || user?.name || ''} ${user?.email || ''}`.toLowerCase()
    return label.includes(inviteQuery)
  })

  const selectedInviteeUsers = availableInvitees.filter((user) => selectedInvitees.includes(user.id))

  const nameValid = touched.name && !validateName(values.name)

  const setField = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    setTouched((prev) => ({ ...prev, [field]: true }))

    if (field === 'name') setErrors((prev) => ({ ...prev, name: validateName(value) }))
    if (field === 'description') setErrors((prev) => ({ ...prev, description: validateDescription(value) }))
    if (field === 'module') setErrors((prev) => ({ ...prev, module: validateModule(value) }))
    if (field === 'privacy') setErrors((prev) => ({ ...prev, privacy: validatePrivacy(value) }))
  }

  const onTagInputChange = (value) => {
    setTagInput(value)
    if (!value.trim()) {
      setTagWarning('')
      return
    }

    if (!value.startsWith('#')) {
      setTagWarning(`⚠️ Tags must start with # — try #${value.trim()} instead`)
    } else {
      setTagWarning('')
    }
  }

  const addTag = () => {
    const raw = tagInput.trim()
    if (!raw) return

    if (!raw.startsWith('#')) {
      setTagWarning(`⚠️ Tags must start with # — try #${raw} instead`)
      return
    }

    const normalized = raw.replace(/^#+/, '').trim()
    if (normalized.length < 2 || normalized.length > 20) {
      setErrors((prev) => ({ ...prev, tags: 'Please add at least 1 tag' }))
      return
    }

    if (tags.length >= 5) {
      setErrors((prev) => ({ ...prev, tags: 'Please add at least 1 tag' }))
      return
    }

    const exists = tags.some((tag) => tag.toLowerCase() === normalized.toLowerCase())
    if (exists) {
      setTagInput('')
      return
    }

    const updated = [...tags, normalized]
    setTags(updated)
    setTagInput('')
    setTagWarning('')
    setErrors((prev) => ({ ...prev, tags: '' }))
  }

  const removeTag = (tagToRemove) => {
    const updated = tags.filter((tag) => tag !== tagToRemove)
    setTags(updated)
    if (updated.length === 0) {
      setErrors((prev) => ({ ...prev, tags: 'Please add at least 1 tag' }))
    }
  }

  const reset = () => {
    setValues(initialValues)
    setTags([])
    setTagInput('')
    setTagWarning('')
    setErrors({})
    setTouched({})
    setInviteSearch('')
    setSelectedInvitees([])
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    let effectiveTags = [...tags]
    const pendingTag = tagInput.trim()
    if (pendingTag.startsWith('#')) {
      const normalizedPendingTag = pendingTag.replace(/^#+/, '').trim()
      const isValidLength = normalizedPendingTag.length >= 2 && normalizedPendingTag.length <= 20
      const isDuplicate = effectiveTags.some((tag) => tag.toLowerCase() === normalizedPendingTag.toLowerCase())
      if (isValidLength && !isDuplicate && effectiveTags.length < 5) {
        effectiveTags = [...effectiveTags, normalizedPendingTag]
      }
    }

    const nextErrors = {
      name: validateName(values.name),
      description: validateDescription(values.description),
      module: validateModule(values.module),
      privacy: validatePrivacy(values.privacy),
      tags: effectiveTags.length < 1 ? 'Please add at least 1 tag' : '',
    }

    setTouched({ name: true, description: true, module: true, privacy: true, tags: true })
    setErrors(nextErrors)

    if (Object.values(nextErrors).some(Boolean)) return

    setIsSubmitting(true)

    try {
      const user = currentUser || (() => {
        try {
          return JSON.parse(localStorage.getItem('currentUser') || 'null')
        } catch {
          return null
        }
      })() || { fullName: 'Unknown User', role: 'student', id: 'unknown' }

      const newClassroom = {
        id: Date.now().toString(),
        name: values.name.trim(),
        description: values.description.trim(),
        module: values.module,
        privacy: values.privacy,
        tags: effectiveTags.map((tag) => tag.replace(/^#+/, '')),
        owner: user.fullName || user.name || 'Unknown User',
        ownerName: user.fullName || user.name || 'Unknown User',
        ownerId: user.id || 'unknown',
        ownerRole: user.role || 'student',
        members: 1,
        memberCount: 1,
        createdDate: new Date().toLocaleDateString('en-GB'),
        status: 'Active',
        isActive: true,
        price: values.price,
      }

      let existing = []
      try {
        const parsed = JSON.parse(localStorage.getItem('createdClassrooms') || '[]')
        existing = Array.isArray(parsed) ? parsed : []
      } catch {
        existing = []
      }

      localStorage.setItem('createdClassrooms', JSON.stringify([newClassroom, ...existing]))

      const inviteeUsers = availableInvitees.filter((user) => selectedInvitees.includes(user.id))
      const createdInvites = createInvitations({
        classroom: newClassroom,
        ownerUser: user,
        invitees: inviteeUsers,
      })

      if ((user.role || '').toLowerCase() === 'tutor') {
        const users = (() => {
          try {
            const parsed = JSON.parse(localStorage.getItem('registeredUsers') || '[]')
            return Array.isArray(parsed) ? parsed : []
          } catch {
            return []
          }
        })()
        const students = users.filter((item) => (item?.role || '').toLowerCase() === 'student' && item?.id)
        const tutorName = user.fullName || user.name || 'Tutor'
        const notifications = students.map((student, index) => ({
          id: `${Date.now()}${student.id}c${index}`,
          userId: student.id,
          title: 'New Classroom Available',
          message: `${tutorName} created a new classroom '${newClassroom.name}' for ${newClassroom.module}. Request to join now!`,
          type: 'classroom',
          isRead: false,
          link: `/classrooms/${newClassroom.id}`,
          createdAt: new Date().toISOString(),
        }))

        const calendarItems = students.map((student, index) => ({
          id: `${Date.now()}${student.id}cc${index}`,
          title: `New Classroom: ${newClassroom.name}`,
          category: 'Classroom Session',
          date: new Date().toLocaleDateString('en-GB'),
          description: `New classroom by ${tutorName} for ${newClassroom.module}. Click to join.`,
          userId: student.id,
          link: `/classrooms/${newClassroom.id}`,
          status: 'upcoming',
          createdAt: new Date().toISOString(),
        }))

        appendNotifications(notifications)
        appendCalendarEvents(calendarItems)
      }

      if (createdInvites.length > 0) {
        showToast(`Classroom created and ${createdInvites.length} invitation(s) sent.`, 'success')
      } else {
        showToast('Classroom created successfully!', 'success')
      }
      reset()
      if (typeof onSuccess === 'function') onSuccess(newClassroom)
      if (typeof onClose === 'function') onClose()
    } catch {
      showToast('Failed to create classroom. Please try again.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Classroom" size="lg">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Classroom Name *</label>
          <div className="relative">
            <input
              type="text"
              value={values.name}
              onChange={(e) => setField('name', e.target.value)}
              className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm pr-9 ${errors.name ? 'border-red-500' : nameValid ? 'border-emerald-500' : 'border-gray-300 dark:border-gray-700'}`}
            />
            {nameValid && <Check className="h-4 w-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />}
          </div>
          {touched.name && errors.name && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.name}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description *</label>
          <textarea
            rows={4}
            value={values.description}
            onChange={(e) => setField('description', e.target.value.slice(0, 300))}
            className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm resize-none ${errors.description ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'}`}
          />
          <div className="flex justify-between mt-1">
            <span className="text-sm text-red-600 dark:text-red-400">{touched.description ? errors.description || '' : ''}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">{values.description.length}/300</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Module *</label>
          <select
            value={values.module}
            onChange={(e) => setField('module', e.target.value)}
            className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm ${errors.module ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'}`}
          >
            <option value="">Select a module</option>
            {MODULE_OPTIONS.map((module) => (
              <option key={module} value={module}>{module}</option>
            ))}
          </select>
          {touched.module && errors.module && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.module}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Privacy *</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setField('privacy', 'private')}
              className={`rounded-lg border px-3 py-2 text-sm font-medium flex items-center justify-center gap-2 ${values.privacy === 'private' ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300'}`}
            >
              <Lock className="h-4 w-4" />
              Private
            </button>
            <button
              type="button"
              onClick={() => setField('privacy', 'shared')}
              className={`rounded-lg border px-3 py-2 text-sm font-medium flex items-center justify-center gap-2 ${values.privacy === 'shared' ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300' : 'border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300'}`}
            >
              <Unlock className="h-4 w-4" />
              Shared
            </button>
          </div>
          {touched.privacy && errors.privacy && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.privacy}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tags *</label>
          <input
            type="text"
            value={tagInput}
            onChange={(e) => onTagInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addTag()
              }
            }}
            placeholder="Type #tag and press Enter"
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
          />
          {tagWarning && <p className="text-sm text-amber-600 dark:text-amber-400 mt-1">{tagWarning}</p>}
          {touched.tags && errors.tags && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.tags}</p>}
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {tags.length} tags added — you can add {Math.max(0, 5 - tags.length)} more
          </p>
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
                  #{tag}
                  <button type="button" onClick={() => removeTag(tag)}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Invite Members</label>
          <input
            type="text"
            placeholder="Search students by name..."
            value={inviteSearch}
            onChange={(e) => setInviteSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
          />
          {shouldShowInviteResults && (
            <div className="mt-2 max-h-36 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg">
              {filteredInvitees.length === 0 ? (
                <p className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400">No students found.</p>
              ) : (
                filteredInvitees.map((person) => {
                  return (
                    <button
                      type="button"
                      key={person.id}
                      onClick={() => {
                        setSelectedInvitees((prev) => [...new Set([...prev, person.id])])
                        setInviteSearch('')
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700/40"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Avatar name={person.fullName || person.name} src={person.avatar} size="sm" />
                        <span className="text-gray-900 dark:text-white truncate">{person.fullName || person.name}</span>
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">Student</span>
                    </button>
                  )
                })
              )}
            </div>
          )}

          <div className="mt-3">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Invited Members (optional)</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Invited students will receive an invitation to join this classroom</p>

            {selectedInviteeUsers.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedInviteeUsers.map((user) => (
                  <span
                    key={user.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                  >
                    {user.fullName || user.name}
                    <button
                      type="button"
                      onClick={() => setSelectedInvitees((prev) => prev.filter((id) => id !== user.id))}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">No invited members selected.</p>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Price</label>
            <span className="text-sm font-semibold text-primary-600 dark:text-primary-300">{values.price === 0 ? 'Free' : `Rs. ${values.price}`}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            step={50}
            value={values.price}
            onChange={(e) => setField('price', Number(e.target.value))}
            className="w-full accent-primary-600"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Set to Free for student peer-learning groups.
            <br />
            Set a price when a tutor is involved in the session.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting}>Create Classroom</Button>
        </div>
      </form>
    </Modal>
  )
}


