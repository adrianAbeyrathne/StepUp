import { useMemo, useState } from 'react'
import { Check, FileText, Upload, X } from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from '../ui/Button'
import { showToast } from '../ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { addNotificationToUsers } from '../../utils/notificationHelper'
import API_CONFIG from '../../src/config/api'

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

const YEAR_OPTIONS = ['Year 1', 'Year 2', 'Year 3']
const CONTENT_TYPES = ['Notes', 'Past Papers', 'Recordings', 'Summaries']
const STUDENT_ALLOWED_TYPES = ['Notes', 'Summaries']
const ACCEPTED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.mp4', '.png', '.jpg', '.jpeg']
const MAX_FILE_SIZE = 10 * 1024 * 1024

const emptyForm = {
  title: '',
  description: '',
  module: '',
  year: '',
  topic: '',
  contentType: '',
  file: null,
}

function formatFileSize(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '0 KB'
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function validateField(name, value, role = 'student') {
  const text = typeof value === 'string' ? value.trim() : value

  if (name === 'title') {
    if (text.length < 5 || text.length > 100) {
      return 'Title must be between 5 and 100 characters'
    }
    return ''
  }

  if (name === 'description') {
    if (!text) return 'Please enter a description'
    return ''
  }

  if (name === 'module') {
    if (!text) return 'Please select a module'
    return ''
  }

  if (name === 'year') {
    if (!text) return 'Please select the academic year'
    return ''
  }

  if (name === 'topic') {
    if (text.length < 3) return 'Please enter a topic (minimum 3 characters)'
    return ''
  }

  if (name === 'contentType') {
    if (!text) return 'Please select a content type'
    if ((role || '').toLowerCase() === 'student' && !STUDENT_ALLOWED_TYPES.includes(text)) {
      return 'Students can only upload Notes and Summaries'
    }
    return ''
  }

  if (name === 'file') {
    if (!value) return 'Please upload a file'
    const extension = `.${(value.name || '').split('.').pop().toLowerCase()}`
    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      return 'Only PDF, Word, PowerPoint, image and video files are allowed'
    }
    if (value.size > MAX_FILE_SIZE) {
      return 'File size must be under 10MB'
    }
    return ''
  }

  return ''
}

function readCurrentUser(authUser) {
  try {
    const stored = JSON.parse(localStorage.getItem('currentUser') || 'null')
    if (stored && typeof stored === 'object') {
      return stored
    }
  } catch {
    // ignore parse error
  }

  return authUser || { fullName: 'Unknown User', role: 'student' }
}

export function UploadForm({ onSuccess, onCancel }) {
  const { currentUser: authUser } = useAuth()
  const [values, setValues] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const currentRole = (readCurrentUser(authUser)?.role || 'student').toLowerCase()

  const fieldValidity = useMemo(() => {
    return {
      title: !validateField('title', values.title, currentRole),
      description: !validateField('description', values.description, currentRole),
      module: !validateField('module', values.module, currentRole),
      year: !validateField('year', values.year, currentRole),
      topic: !validateField('topic', values.topic, currentRole),
      contentType: !validateField('contentType', values.contentType, currentRole),
      file: !validateField('file', values.file, currentRole),
    }
  }, [values, currentRole])

  const isFormValid = Object.values(fieldValidity).every(Boolean)

  const setField = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }))
    setTouched((prev) => ({ ...prev, [name]: true }))
    const nextError = validateField(name, value, currentRole)
    setErrors((prev) => ({ ...prev, [name]: nextError }))
  }

  const touchField = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }))
    const nextError = validateField(name, values[name], currentRole)
    setErrors((prev) => ({ ...prev, [name]: nextError }))
  }

  const validateAll = () => {
    const nextTouched = {
      title: true,
      description: true,
      module: true,
      year: true,
      topic: true,
      contentType: true,
      file: true,
    }

    const nextErrors = {
      title: validateField('title', values.title, currentRole),
      description: validateField('description', values.description, currentRole),
      module: validateField('module', values.module, currentRole),
      year: validateField('year', values.year, currentRole),
      topic: validateField('topic', values.topic, currentRole),
      contentType: validateField('contentType', values.contentType, currentRole),
      file: validateField('file', values.file, currentRole),
    }

    setTouched(nextTouched)
    setErrors(nextErrors)
    return Object.values(nextErrors).every((err) => !err)
  }

  const resetForm = () => {
    setValues(emptyForm)
    setErrors({})
    setTouched({})
  }

  const inputClass = (name) => {
    const showError = touched[name] && errors[name]
    const showValid = touched[name] && !errors[name] && fieldValidity[name]
    if (showError) return 'border-red-500 focus:ring-red-500'
    if (showValid) return 'border-emerald-500 focus:ring-emerald-500'
    return 'border-gray-300 dark:border-gray-700 focus:ring-primary-500'
  }

  const submitForm = (event) => {
    event.preventDefault()

    if (!validateAll()) {
      showToast('Please fix the highlighted fields before submitting.', 'error')
      return
    }

    const user = readCurrentUser(authUser)
    const formattedSize = formatFileSize(values.file?.size || 0)

    const fallbackLocalMaterial = {
      id: Date.now().toString(),
      title: values.title.trim(),
      description: values.description.trim(),
      module: values.module,
      year: values.year,
      topic: values.topic.trim(),
      contentType: values.contentType,
      fileName: values.file.name,
      fileSize: formattedSize,
      uploadedBy: user.fullName || user.name || 'Unknown User',
      uploaderId: user.id || null,
      uploaderRole: user.role || 'student',
      status: 'Pending Verification',
      uploadDate: new Date().toLocaleDateString('en-GB'),
      isHidden: false,
      isRemoved: false,
      version: 1,
      downloadCount: 0,
      versions: [
        {
          versionNumber: 1,
          fileName: values.file.name,
          fileSize: formattedSize,
          changelog: 'Initial upload',
          uploadedBy: user.fullName || user.name || 'Unknown User',
          uploadDate: new Date().toLocaleDateString('en-GB'),
        },
      ],
    }

    setIsSubmitting(true)

    ;(async () => {
      try {
        const formData = new FormData()
        formData.append('title', values.title.trim())
        formData.append('description', values.description.trim())
        formData.append('module', values.module)
        formData.append('year', values.year)
        formData.append('topic', values.topic.trim())
        formData.append('contentType', values.contentType)
        formData.append('file', values.file)

        const token = localStorage.getItem('authToken')
        if (!token) {
          showToast('Please sign in again before uploading.', 'error')
          setIsSubmitting(false)
          return
        }

        const response = await fetch(`${API_CONFIG.baseURL}/materials/upload`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'x-user-email': String(user.email || '').trim().toLowerCase(),
            'x-user-name': String(user.fullName || user.name || '').trim(),
            'x-user-role': String(user.role || 'student').trim(),
          },
          body: formData,
        })

        const payload = await response.json().catch(() => ({}))
        if (!response.ok || !payload?.success) {
          const message = payload?.message || 'Upload failed. Please try again.'
          throw new Error(message)
        }

        const saved = payload?.data || {}
        const normalizedMaterial = {
          ...fallbackLocalMaterial,
          id: saved._id || fallbackLocalMaterial.id,
          fileName: saved.fileName || fallbackLocalMaterial.fileName,
          fileSize: saved.fileSize || fallbackLocalMaterial.fileSize,
          status: saved.status || fallbackLocalMaterial.status,
          uploadDate: saved.createdAt ? new Date(saved.createdAt).toLocaleDateString('en-GB') : fallbackLocalMaterial.uploadDate,
          uploadedBy:
            typeof saved.uploadedBy === 'object'
              ? (saved.uploadedBy.name || saved.uploadedBy.email || fallbackLocalMaterial.uploadedBy)
              : (saved.uploadedBy || fallbackLocalMaterial.uploadedBy),
        }

      const existingRaw = localStorage.getItem('uploadedMaterials')
      const existingParsed = existingRaw ? JSON.parse(existingRaw) : []
      const existing = Array.isArray(existingParsed) ? existingParsed : []
      const updated = [normalizedMaterial, ...existing]
      localStorage.setItem('uploadedMaterials', JSON.stringify(updated))

      if ((user.role || '').toLowerCase() === 'tutor') {
        const users = (() => {
          try {
            const parsed = JSON.parse(localStorage.getItem('registeredUsers') || '[]')
            return Array.isArray(parsed) ? parsed : []
          } catch {
            return []
          }
        })()
        const studentIds = users.filter((item) => (item?.role || '').toLowerCase() === 'student').map((item) => item.id).filter(Boolean)
        const tutorName = user.fullName || user.name || 'Tutor'
        addNotificationToUsers(
          studentIds,
          'New Material from Tutor',
          `${tutorName} uploaded '${normalizedMaterial.title}' for ${normalizedMaterial.module}. Check it out in the library.`,
          'material',
          `/library/${normalizedMaterial.id}`,
        )
      }

      try {
        const activity = JSON.parse(localStorage.getItem('platformActivityLog') || '[]')
        const log = Array.isArray(activity) ? activity : []
        log.unshift({
          id: `act_${Date.now()}`,
          message: `Material uploaded: ${normalizedMaterial.title}`,
          at: new Date().toISOString(),
        })
        localStorage.setItem('platformActivityLog', JSON.stringify(log.slice(0, 100)))
      } catch {
        // ignore
      }

      showToast('Material uploaded and saved to MongoDB successfully.', 'success')
      resetForm()
      window.dispatchEvent(new Event('stepup-materials-updated'))
      if (typeof onSuccess === 'function') {
        onSuccess(normalizedMaterial)
      }
      } catch (error) {
        showToast(error?.message || 'Upload failed. Please try again.', 'error')
    } finally {
      setIsSubmitting(false)
    }
    })()
  }

  return (
    <form onSubmit={submitForm} className="max-w-3xl mx-auto space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title *</label>
        <div className="relative">
          <input
            type="text"
            value={values.title}
            onChange={(e) => setField('title', e.target.value)}
            onBlur={() => touchField('title')}
            maxLength={100}
            className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white ${inputClass('title')}`}
          />
          {touched.title && fieldValidity.title && (
            <Check className="h-4 w-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />
          )}
        </div>
        {touched.title && errors.title && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.title}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description *</label>
        <div className="relative">
          <textarea
            rows={4}
            value={values.description}
            onChange={(e) => setField('description', e.target.value.slice(0, 500))}
            onBlur={() => touchField('description')}
            className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white resize-none ${inputClass('description')}`}
          />
          {touched.description && fieldValidity.description && (
            <Check className="h-4 w-4 text-emerald-600 absolute right-3 top-3" />
          )}
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-sm text-red-600 dark:text-red-400">{touched.description && errors.description ? errors.description : ''}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{values.description.length}/500</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Module *</label>
          <div className="relative">
            <select
              value={values.module}
              onChange={(e) => setField('module', e.target.value)}
              onBlur={() => touchField('module')}
              className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white ${inputClass('module')}`}
            >
              <option value="">Select a module</option>
              {MODULE_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            {touched.module && fieldValidity.module && (
              <Check className="h-4 w-4 text-emerald-600 absolute right-8 top-1/2 -translate-y-1/2" />
            )}
          </div>
          {touched.module && errors.module && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.module}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Year *</label>
          <div className="relative">
            <select
              value={values.year}
              onChange={(e) => setField('year', e.target.value)}
              onBlur={() => touchField('year')}
              className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white ${inputClass('year')}`}
            >
              <option value="">Select academic year</option>
              {YEAR_OPTIONS.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            {touched.year && fieldValidity.year && (
              <Check className="h-4 w-4 text-emerald-600 absolute right-8 top-1/2 -translate-y-1/2" />
            )}
          </div>
          {touched.year && errors.year && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.year}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Topic *</label>
          <div className="relative">
            <input
              type="text"
              value={values.topic}
              onChange={(e) => setField('topic', e.target.value)}
              onBlur={() => touchField('topic')}
              className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white ${inputClass('topic')}`}
            />
            {touched.topic && fieldValidity.topic && (
              <Check className="h-4 w-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />
            )}
          </div>
          {touched.topic && errors.topic && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.topic}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Content Type *</label>
          <div className="relative">
            <select
              value={values.contentType}
              onChange={(e) => setField('contentType', e.target.value)}
              onBlur={() => touchField('contentType')}
              className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white ${inputClass('contentType')}`}
            >
              <option value="">Select content type</option>
              {CONTENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            {touched.contentType && fieldValidity.contentType && (
              <Check className="h-4 w-4 text-emerald-600 absolute right-8 top-1/2 -translate-y-1/2" />
            )}
          </div>
          {touched.contentType && errors.contentType && (
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.contentType}</p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">File Upload *</label>
        <div className={`rounded-xl border-2 border-dashed p-6 text-center ${touched.file && errors.file ? 'border-red-500 bg-red-50 dark:bg-red-900/10' : touched.file && fieldValidity.file ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/10' : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/40'}`}>
          <input
            id="material-file"
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(',')}
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0] || null
              setTouched((prev) => ({ ...prev, file: true }))
              setField('file', selected)
            }}
          />
          <label htmlFor="material-file" className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary-100 text-primary-700 hover:bg-primary-200">
            <Upload className="h-4 w-4" />
            Choose File
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">Accepted: PDF, Word, PowerPoint, image, video (max 10MB)</p>
        </div>
        {touched.file && errors.file && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.file}</p>}

        {values.file && !errors.file && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 p-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="h-5 w-5 text-emerald-600" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{values.file.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(values.file.size)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setField('file', null)
                setTouched((prev) => ({ ...prev, file: true }))
              }}
              className="text-gray-500 hover:text-red-600"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        {typeof onCancel === 'function' && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={!isFormValid || isSubmitting} isLoading={isSubmitting}>
          Upload Material
        </Button>
      </div>
    </form>
  )
}
