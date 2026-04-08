import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  Download,
  FileText,
  FileX,
  Flag,
  History,
  Layers,
  Pencil,
  Star,
  Tag,
  Trash2,
  Upload,
  Video,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { StatusBadge } from '../components/materials/StatusBadge'
import { VersionTimeline } from '../components/materials/VersionTimeline'
import { showToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import { addNotificationToUsers } from '../utils/notificationHelper'
import {
  buildMaterialPlaceholderContent,
  canDownloadVerifiedMaterial,
  incrementMaterialDownloadCount,
  triggerTextDownload,
} from '../utils/fileDownload'
import {
  addAdminNotification,
  getCombinedMaterials,
  getMaterialById,
  getReports,
  getUploadedMaterials,
  setUploadedMaterials,
  addReport,
  addMaterialRating,
  addMaterialComment,
  updateMaterialComment,
  deleteMaterialComment,
  getMaterialFeedback,
  getMaterialComments,
  getRegisteredUsers,
} from '../utils/contentWorkflow'
import { mockMaterials } from '../data/mockData'

const ACCEPTED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.mp4', '.png', '.jpg', '.jpeg']
const MAX_FILE_SIZE = 10 * 1024 * 1024

function normalizeType(type) {
  const raw = (type || '').toString().toLowerCase().trim()
  if (raw === 'past papers' || raw === 'past-paper' || raw === 'past-papers') return 'Past Papers'
  if (raw === 'recordings' || raw === 'recording') return 'Recordings'
  if (raw === 'summaries' || raw === 'summary') return 'Summaries'
  return 'Notes'
}

function normalizeStatus(status) {
  const raw = (status || '').toString().toLowerCase().trim()
  if (raw === 'verified') return 'Verified'
  if (raw === 'rejected') return 'Rejected'
  if (raw === 'under review' || raw === 'under-review') return 'Under Review'
  if (raw === 'flagged') return 'Flagged'
  return 'Pending Verification'
}

function normalizeYear(year) {
  const raw = (year || '').toString().toLowerCase()
  if (raw.includes('1st')) return 'Year 1'
  if (raw.includes('2nd')) return 'Year 2'
  if (raw.includes('3rd')) return 'Year 3'
  return year || 'Year 1'
}

function formatDateFromMaterial(material) {
  if (material.uploadDate) return material.uploadDate
  if (material.uploadedAt) {
    const parsed = new Date(material.uploadedAt)
    if (!Number.isNaN(parsed.getTime())) return parsed.toLocaleDateString('en-GB')
  }
  return new Date().toLocaleDateString('en-GB')
}

function formatFileSize(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '0 KB'
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function uploaderName(uploadedBy) {
  if (!uploadedBy) return 'Unknown User'
  if (typeof uploadedBy === 'string') return uploadedBy
  return uploadedBy.fullName || uploadedBy.name || 'Unknown User'
}

function uploaderRole(material) {
  if (material.uploaderRole) return material.uploaderRole
  if (typeof material.uploadedBy === 'object' && material.uploadedBy.role) return material.uploadedBy.role
  return 'student'
}

function getMockMaterialById(id) {
  if (!Array.isArray(mockMaterials)) return null
  return mockMaterials.find((item) => item?.id?.toString() === id?.toString()) || null
}

function getLibraryMaterialPool() {
  const uploaded = getCombinedMaterials({ includeHidden: true, includeRemoved: true })
  const mock = Array.isArray(mockMaterials) ? mockMaterials : []
  return [...uploaded, ...mock]
}

function ContentTypeBadge({ type }) {
  const normalized = normalizeType(type)
  const config = {
    Notes: {
      cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
      icon: FileText,
    },
    'Past Papers': {
      cls: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
      icon: BookOpen,
    },
    Recordings: {
      cls: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
      icon: Video,
    },
    Summaries: {
      cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
      icon: Layers,
    },
  }
  const item = config[normalized] || config.Notes
  const Icon = item.icon

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${item.cls}`}>
      <Icon className="h-4 w-4" />
      {normalized}
    </span>
  )
}

function ReportForm({ onSubmit, onCancel }) {
  const [reason, setReason] = useState('')
  const [comment, setComment] = useState('')
  const [errors, setErrors] = useState({})

  const submit = () => {
    const nextErrors = {}
    if (!reason) nextErrors.reason = 'Please select a reason for reporting'
    if (comment.trim() && comment.trim().length < 10) {
      nextErrors.comment = 'Comment must be at least 10 characters if provided'
    }
    if (comment.length > 300) {
      nextErrors.comment = 'Comment must be at least 10 characters if provided'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSubmit({ reason, comment: comment.trim() })
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0, y: -4 }}
      animate={{ opacity: 1, height: 'auto', y: 0 }}
      exit={{ opacity: 0, height: 0, y: -4 }}
      className="mt-4 p-4 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 space-y-3"
    >
      <div>
        <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">Reason *</label>
        <select
          value={reason}
          onChange={(e) => {
            setReason(e.target.value)
            setErrors((prev) => ({ ...prev, reason: '' }))
          }}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
        >
          <option value="">Select reason</option>
          <option value="Incorrect Content">Incorrect Content</option>
          <option value="Inappropriate">Inappropriate</option>
          <option value="Duplicate">Duplicate</option>
          <option value="Copyright Issue">Copyright Issue</option>
          <option value="Other">Other</option>
        </select>
        {errors.reason && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.reason}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">Comments (Optional)</label>
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value.slice(0, 300))
            setErrors((prev) => ({ ...prev, comment: '' }))
          }}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm resize-none"
        />
        <div className="flex justify-between mt-1">
          <span className="text-sm text-red-600 dark:text-red-400">{errors.comment || ''}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{comment.length}/300</span>
        </div>
      </div>

      <div className="flex gap-2">
        <Button size="sm" onClick={submit}>Submit Report</Button>
        <Button size="sm" variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </motion.div>
  )
}

function VersionUploadForm({ currentFileName, onSubmit, onCancel }) {
  const [file, setFile] = useState(null)
  const [changelog, setChangelog] = useState('')
  const [errors, setErrors] = useState({})

  const validateFile = (candidate) => {
    if (!candidate) return 'Please upload a file'

    const extension = `.${(candidate.name || '').split('.').pop().toLowerCase()}`
    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      return 'Only PDF, Word, PowerPoint, image and video files are allowed'
    }
    if (candidate.size > MAX_FILE_SIZE) {
      return 'File size must be under 10MB'
    }
    if ((candidate.name || '').trim() === (currentFileName || '').trim()) {
      return 'This appears to be the same file. Please upload an updated version.'
    }
    return ''
  }

  const submit = () => {
    const nextErrors = {}
    const fileError = validateFile(file)
    if (fileError) nextErrors.file = fileError

    const cleanChangelog = changelog.trim()
    if (!cleanChangelog || cleanChangelog.length < 10 || cleanChangelog.length > 300) {
      nextErrors.changelog = 'Changelog must be between 10 and 300 characters'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSubmit({ file, changelog: cleanChangelog })
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0, y: -4 }}
      animate={{ opacity: 1, height: 'auto', y: 0 }}
      exit={{ opacity: 0, height: 0, y: -4 }}
      className="mt-4 p-4 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 space-y-3"
    >
      <div>
        <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">File *</label>
        <input
          type="file"
          accept={ACCEPTED_EXTENSIONS.join(',')}
          onChange={(e) => {
            const selected = e.target.files?.[0] || null
            setFile(selected)
            setErrors((prev) => ({ ...prev, file: validateFile(selected) }))
          }}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
        />
        {file && !errors.file && (
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            {file.name} ({formatFileSize(file.size)})
          </p>
        )}
        {errors.file && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.file}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">Changelog *</label>
        <textarea
          rows={3}
          value={changelog}
          onChange={(e) => {
            setChangelog(e.target.value.slice(0, 300))
            setErrors((prev) => ({ ...prev, changelog: '' }))
          }}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm resize-none"
        />
        <div className="flex justify-between mt-1">
          <span className="text-sm text-red-600 dark:text-red-400">{errors.changelog || ''}</span>
          <span className="text-xs text-gray-500 dark:text-gray-400">{changelog.length}/300</span>
        </div>
      </div>

      <div className="flex gap-2">
        <Button size="sm" onClick={submit}>Upload Version</Button>
        <Button size="sm" variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </motion.div>
  )
}

export function MaterialDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  const [material, setMaterial] = useState(null)
  const [source, setSource] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showReportForm, setShowReportForm] = useState(false)
  const [showVersionForm, setShowVersionForm] = useState(false)
  const [hasReported, setHasReported] = useState(false)
  const [downloadCount, setDownloadCount] = useState(0)
  const [ratingEntries, setRatingEntries] = useState([])
  const [commentEntries, setCommentEntries] = useState([])
  const [selectedRating, setSelectedRating] = useState(0)
  const [feedbackComment, setFeedbackComment] = useState('')
  const [ratingError, setRatingError] = useState('')
  const [commentError, setCommentError] = useState('')
  const [editingCommentId, setEditingCommentId] = useState('')
  const [editingCommentText, setEditingCommentText] = useState('')
  const [editCommentError, setEditCommentError] = useState('')

  useEffect(() => {
    const uploadedResolved = getMaterialById(id, { includeHidden: true })
    const mockResolved = getMockMaterialById(id)
    const resolved = uploadedResolved || mockResolved
    setMaterial(resolved)
    setSource(uploadedResolved ? 'uploaded' : (mockResolved ? 'mock' : null))
    setIsLoading(false)
    let count = Number(resolved?.downloadCount) || 0
    try {
      const map = JSON.parse(localStorage.getItem('materialDownloadCounts') || '{}')
      if (map && typeof map === 'object' && map[resolved?.id] >= 0) {
        count = Number(map[resolved.id]) || 0
      }
    } catch {
      // ignore parse error
    }
    setDownloadCount(count)

    try {
      const reportedList = getReports()
      setHasReported(reportedList.some((report) => report.materialId?.toString() === resolved?.id?.toString()))
    } catch {
      setHasReported(false)
    }

    try {
      setRatingEntries(getMaterialFeedback(resolved?.id))
      setCommentEntries(getMaterialComments(resolved?.id))
    } catch {
      setRatingEntries([])
      setCommentEntries([])
    }
  }, [id])

  const normalized = useMemo(() => {
    if (!material) return null

    const convertedVersions = Array.isArray(material.versions)
      ? material.versions
      : [
          {
            versionNumber: material.version || 1,
            fileName: material.fileName || material.fileUrl || '-',
            fileSize: material.fileSize || '-',
            changelog: 'Initial upload',
            uploadedBy: uploaderName(material.uploadedBy),
            uploadDate: formatDateFromMaterial(material),
          },
        ]

    return {
      ...material,
      id: material.id,
      title: material.title || 'Untitled Material',
      module: material.module || 'Unknown Module',
      year: normalizeYear(material.year),
      topic: material.topic || '-',
      contentType: normalizeType(material.contentType),
      status: normalizeStatus(material.status),
      fileName: material.fileName || '-',
      fileSize: material.fileSize || '-',
      uploadDate: formatDateFromMaterial(material),
      uploadedByName: uploaderName(material.uploadedBy),
      uploaderRole: uploaderRole(material),
      uploaderAvatar: typeof material.uploadedBy === 'object' ? material.uploadedBy.avatar : undefined,
      version: material.version || material.currentVersion || 1,
      versions: convertedVersions,
      downloadCount,
    }
  }, [material, downloadCount])

  const relatedMaterials = useMemo(() => {
    if (!material?.module) return []

    return getLibraryMaterialPool()
      .filter((item) => item && item.id?.toString() !== material.id?.toString() && item.module === material.module)
      .slice(0, 3)
  }, [material])

  const isUploader =
    !!currentUser &&
    !!normalized &&
    (currentUser.fullName || currentUser.name || '') === normalized.uploadedByName

  const canDownload = !!normalized && canDownloadVerifiedMaterial(normalized, currentUser)
  const pendingVerification = !!normalized && normalized.status !== 'Verified'
  const currentUserId = currentUser?.id?.toString()
  const userHasVoted = ratingEntries.some((entry) => entry?.userId?.toString() === currentUserId)
  const commentWordCount = feedbackComment.trim() ? feedbackComment.trim().split(/\s+/).filter(Boolean).length : 0

  const todayCommentCount = useMemo(() => {
    if (!currentUserId) return 0
    const today = new Date().toDateString()
    return commentEntries.filter((entry) => (
      entry?.userId?.toString() === currentUserId && new Date(entry?.createdAt).toDateString() === today
    )).length
  }, [commentEntries, currentUserId])

  const remainingCommentsToday = Math.max(0, 3 - todayCommentCount)
  const hasReachedCommentLimit = remainingCommentsToday <= 0

  const uploaderTrustScore = useMemo(() => {
    if (!normalized) return 0

    const uploaderId = material?.uploadedBy?.id?.toString() || material?.uploaderId?.toString() || ''
    const uploaderDisplayName = uploaderName(material?.uploadedBy)

    const pool = getLibraryMaterialPool()
    const uploaderMaterials = pool.filter((item) => {
      const itemUploaderId = item?.uploadedBy?.id?.toString() || item?.uploaderId?.toString() || ''
      if (uploaderId && itemUploaderId) return itemUploaderId === uploaderId
      return uploaderName(item?.uploadedBy) === uploaderDisplayName
    })

    if (uploaderMaterials.length === 0) {
      return typeof material?.uploadedBy?.trustScore === 'number' ? material.uploadedBy.trustScore : 0
    }

    const averageFromVotes = uploaderMaterials.reduce((sum, item) => {
      const localRatings = getMaterialFeedback(item?.id)
      const localCount = localRatings.length
      const localSum = localRatings.reduce((inner, ratingItem) => inner + (Number(ratingItem?.rating) || 0), 0)
      const baseAverage = Number(item?.rating) || 0
      const baseCount = Number(item?.ratingCount) || 0
      const totalCount = baseCount + localCount
      if (totalCount <= 0) return sum
      return sum + ((baseAverage * baseCount) + localSum) / totalCount
    }, 0) / uploaderMaterials.length

    const computedScore = Math.round((Math.max(0, Math.min(5, averageFromVotes)) / 5) * 100)

    const registeredMatch = getRegisteredUsers().find((user) => {
      if (!user) return false
      if (uploaderId && user?.id?.toString() === uploaderId) return true
      return (user.fullName || user.name || '') === uploaderDisplayName
    })

    const storedTrust = typeof registeredMatch?.trustScore === 'number'
      ? registeredMatch.trustScore
      : (typeof material?.uploadedBy?.trustScore === 'number' ? material.uploadedBy.trustScore : null)

    return storedTrust == null ? computedScore : Math.round((storedTrust + computedScore) / 2)
  }, [material, normalized, ratingEntries])

  const ratingSummary = useMemo(() => {
    const baseAverage = Number(normalized?.rating) || 0
    const baseCount = Number(normalized?.ratingCount) || 0
    const newCount = ratingEntries.length
    const newSum = ratingEntries.reduce((sum, entry) => sum + (Number(entry?.rating) || 0), 0)
    const totalCount = baseCount + newCount

    if (totalCount <= 0) {
      return { average: 0, count: 0 }
    }

    const weightedAverage = ((baseAverage * baseCount) + newSum) / totalCount
    return {
      average: weightedAverage,
      count: totalCount,
    }
  }, [normalized?.rating, normalized?.ratingCount, ratingEntries])

  const handleSubmitRating = () => {
    if (!currentUser?.id) {
      setRatingError('Please log in to submit a rating')
      return
    }

    if (userHasVoted) {
      setRatingError('You have already voted for this material')
      return
    }

    if (!Number.isInteger(selectedRating) || selectedRating < 1 || selectedRating > 5) {
      setRatingError('Please select a star rating from 1 to 5')
      return
    }

    try {
      addMaterialRating({
        materialId: normalized.id,
        userId: currentUser.id,
        userName: currentUser.fullName || currentUser.name || 'Unknown User',
        rating: selectedRating,
      })
      setRatingEntries(getMaterialFeedback(normalized.id))
      setSelectedRating(0)
      setRatingError('')
      showToast('Your rating has been submitted!', 'success')
    } catch (error) {
      setRatingError(error?.message || 'Unable to submit rating right now')
    }
  }

  const handleSubmitComment = () => {
    if (!currentUser?.id) {
      setCommentError('Please log in to submit a comment')
      return
    }

    const trimmedComment = feedbackComment.trim()
    if (!trimmedComment) {
      setCommentError('Please enter a comment before submitting')
      return
    }

    if (commentWordCount > 50) {
      setCommentError('Feedback comment cannot exceed 50 words')
      return
    }

    if (hasReachedCommentLimit) {
      setCommentError('You can add only 3 comments per day for this material')
      return
    }

    try {
      addMaterialComment({
        materialId: normalized.id,
        userId: currentUser.id,
        userName: currentUser.fullName || currentUser.name || 'Unknown User',
        comment: trimmedComment,
      })
      setCommentEntries(getMaterialComments(normalized.id))
      setFeedbackComment('')
      setCommentError('')
      showToast('Your comment has been submitted!', 'success')
    } catch (error) {
      setCommentError(error?.message || 'Unable to submit comment right now')
    }
  }

  const startEditingComment = (entry) => {
    setEditingCommentId(entry?.id?.toString() || '')
    setEditingCommentText(String(entry?.comment || ''))
    setEditCommentError('')
  }

  const cancelEditingComment = () => {
    setEditingCommentId('')
    setEditingCommentText('')
    setEditCommentError('')
  }

  const handleSaveEditedComment = (entry) => {
    if (!currentUser?.id) {
      setEditCommentError('Please log in to edit your comment')
      return
    }

    const cleaned = editingCommentText.trim()
    const words = cleaned ? cleaned.split(/\s+/).filter(Boolean).length : 0
    if (!cleaned) {
      setEditCommentError('Comment is required')
      return
    }
    if (words > 50) {
      setEditCommentError('Comment cannot exceed 50 words')
      return
    }

    try {
      updateMaterialComment({
        materialId: normalized.id,
        commentId: entry.id,
        userId: currentUser.id,
        comment: cleaned,
      })
      setCommentEntries(getMaterialComments(normalized.id))
      cancelEditingComment()
      showToast('Comment updated successfully!', 'success')
    } catch (error) {
      setEditCommentError(error?.message || 'Unable to update comment right now')
    }
  }

  const handleDeleteComment = (entry) => {
    if (!currentUser?.id) {
      showToast('Please log in to delete your comment', 'error')
      return
    }

    try {
      deleteMaterialComment({
        materialId: normalized.id,
        commentId: entry.id,
        userId: currentUser.id,
      })
      setCommentEntries(getMaterialComments(normalized.id))
      if (editingCommentId === entry?.id?.toString()) {
        cancelEditingComment()
      }
      showToast('Comment deleted successfully!', 'success')
    } catch (error) {
      showToast(error?.message || 'Unable to delete comment right now', 'error')
    }
  }

  const handleDownload = () => {
    if (!canDownload) {
      showToast('This material is not yet verified for download', 'error')
      return
    }

    const content = buildMaterialPlaceholderContent(normalized)
    const fallbackName = `${normalized?.title || 'material'}.txt`
    const fileName = normalized?.fileName && normalized.fileName !== '-' ? normalized.fileName : fallbackName
    triggerTextDownload(content, fileName)

    const nextCount = incrementMaterialDownloadCount(normalized.id)
    setDownloadCount(nextCount)

    try {
      const uploaded = getUploadedMaterials()
      const updated = uploaded.map((item) => {
        if (item.id?.toString() !== normalized.id?.toString()) return item
        return { ...item, downloadCount: nextCount }
      })
      setUploadedMaterials(updated)
    } catch {
      // ignore persistence errors for non-uploaded mocks
    }

    try {
      const parsed = JSON.parse(localStorage.getItem('materialDownloadCounts') || '{}')
      const map = parsed && typeof parsed === 'object' ? parsed : {}
      map[normalized.id] = nextCount
      localStorage.setItem('materialDownloadCounts', JSON.stringify(map))
    } catch {
      // ignore parse/write errors
    }

    try {
      const parsed = JSON.parse(localStorage.getItem('materialDownloadUsers') || '{}')
      const map = parsed && typeof parsed === 'object' ? parsed : {}
      const users = Array.isArray(map[normalized.id]) ? map[normalized.id] : []
      if (currentUser?.id && !users.some((item) => item?.toString() === currentUser.id?.toString())) {
        map[normalized.id] = [...users, currentUser.id]
        localStorage.setItem('materialDownloadUsers', JSON.stringify(map))
      }
    } catch {
      // ignore
    }

    showToast(`Downloading ${fileName}...`, 'info')
  }

  const submitReport = ({ reason, comment }) => {
    try {
      addReport({
        materialId: normalized.id,
        materialTitle: normalized.title,
        reason,
        comment,
        reportedBy: currentUser?.fullName || currentUser?.name || 'Unknown User',
        reportedById: currentUser?.id || null,
      })
      addAdminNotification({
        type: 'Report',
        message: `New report submitted for "${normalized.title}".`,
      })
      setHasReported(true)
      setShowReportForm(false)
      showToast('Report submitted. Our team will review this.', 'success')
    } catch {
      showToast('Unable to submit report right now.', 'error')
    }
  }

  const uploadNewVersion = ({ file, changelog }) => {
    try {
      const uploaded = getUploadedMaterials()
      const targetIndex = uploaded.findIndex((item) => item.id?.toString() === normalized.id?.toString())

      if (targetIndex < 0) {
        showToast('Version upload is available only for user uploaded materials.', 'error')
        return
      }

      const target = uploaded[targetIndex]
      const nextVersion = (target.version || 1) + 1
      const nextEntry = {
        versionNumber: nextVersion,
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        changelog,
        uploadedBy: currentUser?.fullName || currentUser?.name || 'Unknown User',
        uploadDate: new Date().toLocaleDateString('en-GB'),
      }

      const existingVersions = Array.isArray(target.versions) ? target.versions : []
      const updatedMaterial = {
        ...target,
        version: nextVersion,
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        versions: [nextEntry, ...existingVersions],
      }

      const updatedList = [...uploaded]
      updatedList[targetIndex] = updatedMaterial
      setUploadedMaterials(updatedList)

      const subscriberIds = (() => {
        try {
          const parsed = JSON.parse(localStorage.getItem('materialDownloadUsers') || '{}')
          const map = parsed && typeof parsed === 'object' ? parsed : {}
          return Array.isArray(map[normalized.id]) ? map[normalized.id] : []
        } catch {
          return []
        }
      })()
      addNotificationToUsers(
        subscriberIds,
        'Material Updated',
        `'${normalized.title}' has been updated to Version ${nextVersion}. Check out what's new.`,
        'new_version',
        `/library/${normalized.id}`,
      )

      setMaterial(updatedMaterial)
      setShowVersionForm(false)
      showToast('New version uploaded successfully!', 'success')
    } catch {
      showToast('Failed to upload new version.', 'error')
    }
  }

  if (isLoading) {
    return <div className="h-52 flex items-center justify-center text-gray-500">Loading...</div>
  }

  if (!normalized) {
    return (
      <div className="py-20 text-center">
        <FileX className="h-14 w-14 text-gray-400 mx-auto" />
        <h2 className="mt-4 text-2xl font-bold text-gray-900 dark:text-white">Material Not Found</h2>
        <p className="mt-2 text-gray-600 dark:text-gray-400">This material may have been removed or the link is invalid.</p>
        <Button className="mt-5" onClick={() => navigate('/library')}>Back to Library</Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/library')}>
        Back to Library
      </Button>

      <nav className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
        <button className="hover:text-primary-600" onClick={() => navigate('/library')}>Library</button>
        <span>{'>'}</span>
        <span>{normalized.module}</span>
        <span>{'>'}</span>
        <span className="font-medium text-gray-900 dark:text-white truncate">{normalized.title}</span>
      </nav>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <ContentTypeBadge type={normalized.contentType} />
          <StatusBadge status={normalized.status} />
          <Badge variant="primary">Version {normalized.version}</Badge>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{normalized.title}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            <Info icon={BookOpen} label="Module" value={normalized.module} />
            <Info icon={Calendar} label="Year" value={normalized.year} />
            <Info icon={Tag} label="Topic" value={normalized.topic} />
            <Info icon={Layers} label="Content Type" value={normalized.contentType} />
            <Info icon={FileText} label="File Name" value={normalized.fileName} />
            <Info icon={Clock} label="File Size" value={normalized.fileSize} />
            <Info icon={Calendar} label="Upload Date" value={normalized.uploadDate} />
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Description</h3>
            <p className="text-gray-600 dark:text-gray-400">{normalized.description || '-'}</p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="font-semibold text-gray-900 dark:text-white">Rating & Feedback</h3>
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Star
                      key={value}
                      className={`h-4 w-4 ${value <= Math.round(ratingSummary.average) ? 'text-amber-500 fill-current' : 'text-gray-300 dark:text-gray-600'}`}
                    />
                  ))}
                </div>
                <span>{ratingSummary.average.toFixed(1)} ({ratingSummary.count} ratings)</span>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4 space-y-3">
              <p className="text-sm text-gray-700 dark:text-gray-300">Rate this material (one vote per user):</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      if (userHasVoted) return
                      setSelectedRating(value)
                      setRatingError('')
                    }}
                    className={`p-1 ${userHasVoted ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    disabled={userHasVoted}
                    title={`${value} star${value > 1 ? 's' : ''}`}
                  >
                    <Star
                      className={`h-6 w-6 ${(value <= selectedRating || (userHasVoted && value <= (ratingEntries.find((entry) => entry?.userId?.toString() === currentUserId)?.rating || 0))) ? 'text-amber-500 fill-current' : 'text-gray-300 dark:text-gray-600'}`}
                    />
                  </button>
                ))}
              </div>

              {ratingError && <p className="text-sm text-red-600 dark:text-red-400">{ratingError}</p>}
              {userHasVoted && <p className="text-sm text-emerald-600 dark:text-emerald-400">You have already voted for this material.</p>}

              <Button size="sm" onClick={handleSubmitRating} disabled={userHasVoted}>
                Submit Rating
              </Button>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4 space-y-3">
              <p className="text-sm text-gray-700 dark:text-gray-300">Add a comment:</p>
              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                  Comment
                </label>
                <textarea
                  rows={3}
                  value={feedbackComment}
                  onChange={(e) => {
                    setFeedbackComment(e.target.value)
                    setCommentError('')
                  }}
                  disabled={hasReachedCommentLimit}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm resize-none disabled:bg-gray-100 disabled:dark:bg-gray-700"
                  placeholder="Share useful feedback about this material"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {commentWordCount}/50 words
                </p>
              </div>

              {commentError && <p className="text-sm text-red-600 dark:text-red-400">{commentError}</p>}
              {hasReachedCommentLimit && <p className="text-sm text-amber-600 dark:text-amber-400">Daily comment limit reached for this material.</p>}

              <Button size="sm" onClick={handleSubmitComment} disabled={hasReachedCommentLimit}>
                Submit Comment
              </Button>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Recent Comments</h4>
              {commentEntries.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">No comments submitted yet.</p>
              ) : (
                <div className="space-y-2">
                  {commentEntries.slice(0, 5).map((entry) => (
                    <div key={entry.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{entry.userName || 'Unknown User'}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{new Date(entry.createdAt).toLocaleString()}</p>
                      </div>

                      {editingCommentId === entry?.id?.toString() ? (
                        <div className="mt-2 space-y-2">
                          <textarea
                            rows={3}
                            value={editingCommentText}
                            onChange={(e) => {
                              setEditingCommentText(e.target.value)
                              setEditCommentError('')
                            }}
                            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm resize-none"
                          />
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {editingCommentText.trim() ? editingCommentText.trim().split(/\s+/).filter(Boolean).length : 0}/50 words
                          </p>
                          {editCommentError && <p className="text-sm text-red-600 dark:text-red-400">{editCommentError}</p>}
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleSaveEditedComment(entry)}>Save</Button>
                            <Button size="sm" variant="secondary" onClick={cancelEditingComment}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{entry.comment}</p>
                          {entry?.userId?.toString() === currentUserId && (
                            <div className="mt-2 flex gap-2">
                              <Button size="sm" variant="secondary" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={() => startEditingComment(entry)}>
                                Edit
                              </Button>
                              <Button size="sm" variant="ghost" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => handleDeleteComment(entry)}>
                                Delete
                              </Button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                Comment limit for this material: {todayCommentCount}/3 used today. Each comment can contain up to 50 words.
              </p>
            </div>
          </div>

          {pendingVerification && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4">
              <p className="text-sm text-amber-700 dark:text-amber-300">
                ⏳ This material is pending verification and cannot be downloaded yet.
              </p>
            </div>
          )}

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex flex-wrap gap-3">
              <Button
                leftIcon={<Download className="h-4 w-4" />}
                onClick={handleDownload}
                disabled={!canDownload}
                title={!canDownload ? 'This material must be verified before downloading' : 'Download material'}
                className={!canDownload ? 'bg-gray-300 text-gray-600 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-400' : ''}
              >
                DOWNLOAD
              </Button>
              <Button
                variant="secondary"
                leftIcon={<Flag className="h-4 w-4" />}
                disabled={hasReported}
                onClick={() => setShowReportForm((prev) => !prev)}
              >
                REPORT
              </Button>
              {isUploader && (
                <Button
                  variant="ghost"
                  leftIcon={<Upload className="h-4 w-4" />}
                  onClick={() => setShowVersionForm((prev) => !prev)}
                >
                  UPLOAD NEW VERSION
                </Button>
              )}
            </div>

            {hasReported && <p className="text-sm text-amber-600 dark:text-amber-400 mt-3">You have already reported this material</p>}

            <AnimatePresence>
              {showReportForm && !hasReported && (
                <ReportForm onSubmit={submitReport} onCancel={() => setShowReportForm(false)} />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showVersionForm && isUploader && (
                <VersionUploadForm
                  currentFileName={normalized.fileName}
                  onSubmit={uploadNewVersion}
                  onCancel={() => setShowVersionForm(false)}
                />
              )}
            </AnimatePresence>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <History className="h-5 w-5" />
              Version History
            </h3>
            <VersionTimeline
              versions={normalized.versions}
              currentVersion={normalized.version}
              onDownloadVersion={(version) => {
                showToast(`Downloading version ${version.versionNumber || 1}...`, 'info')
              }}
            />
          </div>

          {relatedMaterials.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">More from {normalized.module}</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {relatedMaterials.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => navigate(`/library/${item.id}`)}
                    className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 cursor-pointer"
                  >
                    <p className="font-medium text-gray-900 dark:text-white line-clamp-2">{item.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{normalizeType(item.contentType)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Uploaded By</h4>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={normalized.uploadedByName} src={normalized.uploaderAvatar} size="md" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{normalized.uploadedByName}</p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">Trust Score: {uploaderTrustScore}/100</p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 capitalize">{normalized.uploaderRole}</span>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Uploaded on {normalized.uploadDate}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Stats</h4>
            <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{normalized.downloadCount}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">Downloads</p>
          </div>

          {source === 'mock' && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              This item comes from mock data. Local updates apply to user-uploaded materials.
            </p>
          )}
        </aside>
      </div>
    </div>
  )
}

function Info({ icon: Icon, label, value }) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
      <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
        <Icon className="h-4 w-4" />
        <span className="text-xs uppercase tracking-wide">{label}</span>
      </div>
      <p className="mt-1 text-sm font-semibold text-gray-900 dark:text-white break-words">{value || '-'}</p>
    </div>
  )
}
