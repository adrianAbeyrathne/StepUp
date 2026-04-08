import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Download, Star } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { StatusBadge } from './StatusBadge'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { showToast } from '../ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { getMaterialFeedback } from '../../utils/contentWorkflow'
import {
  buildMaterialPlaceholderContent,
  canDownloadVerifiedMaterial,
  incrementMaterialDownloadCount,
  triggerTextDownload,
} from '../../utils/fileDownload'

function normalizeType(type) {
  const raw = (type || '').toString().toLowerCase().trim()
  if (raw === 'past papers' || raw === 'past-paper' || raw === 'past-papers') return 'Past Papers'
  if (raw === 'recording' || raw === 'recordings') return 'Recordings'
  if (raw === 'summary' || raw === 'summaries') return 'Summaries'
  return 'Notes'
}

function normalizeStatus(status) {
  const raw = (status || '').toString().toLowerCase().trim()
  if (raw === 'verified') return 'Verified'
  if (raw === 'rejected') return 'Rejected'
  if (raw === 'pending verification' || raw === 'pending') return 'Pending Verification'
  return status || 'Pending Verification'
}

function getUploaderName(uploadedBy) {
  if (!uploadedBy) return 'Unknown User'
  if (typeof uploadedBy === 'string') return uploadedBy
  return uploadedBy.fullName || uploadedBy.name || 'Unknown User'
}

function getUploadDate(material) {
  if (material.uploadDate) return material.uploadDate
  if (material.uploadedAt) {
    const parsed = new Date(material.uploadedAt)
    if (!Number.isNaN(parsed.getTime())) return parsed.toLocaleDateString('en-GB')
  }
  return '-'
}

export function MaterialCard({ material, viewMode = 'grid' }) {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const verifiedForDownload = canDownloadVerifiedMaterial(material, currentUser)
  const [displayDownloadCount, setDisplayDownloadCount] = useState(Number(material?.downloadCount) || 0)

  useEffect(() => {
    setDisplayDownloadCount(Number(material?.downloadCount) || 0)
  }, [material?.id, material?.downloadCount])

  const feedbackEntries = getMaterialFeedback(material?.id)
  const baseAverage = Number(material?.rating) || 0
  const baseCount = Number(material?.ratingCount) || 0
  const localCount = feedbackEntries.length
  const localSum = feedbackEntries.reduce((sum, entry) => sum + (Number(entry?.rating) || 0), 0)
  const totalRatingCount = baseCount + localCount
  const averageRating = totalRatingCount > 0
    ? ((baseAverage * baseCount) + localSum) / totalRatingCount
    : 0

  const onDownload = (event) => {
    event.stopPropagation()

    if (!verifiedForDownload) {
      showToast('This material is not yet verified for download', 'error')
      return
    }

    const content = buildMaterialPlaceholderContent(material)
    const fallbackName = `${material?.title || 'material'}.txt`
    const fileName = material?.fileName || fallbackName
    triggerTextDownload(content, fileName)

    const nextCount = incrementMaterialDownloadCount(material?.id)
    setDisplayDownloadCount(nextCount)
    showToast(`Downloading ${fileName}...`, 'info')
  }

  const type = normalizeType(material?.contentType)
  const status = normalizeStatus(material?.status)
  const year = material?.year || 'Year 1'

  const typeStyles = {
    Notes: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    'Past Papers': 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
    Recordings: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    Summaries: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  }

  const statusBorders = {
    'Pending Verification': 'border-l-4 border-l-amber-400',
    Verified: 'border-l-4 border-l-emerald-500',
    Rejected: 'border-l-4 border-l-red-500',
  }

  const borderClass = statusBorders[status] || 'border-l-4 border-l-gray-300'

  if (viewMode === 'list') {
    return (
      <motion.div
        whileHover={{ y: -2 }}
        className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 cursor-pointer ${borderClass}`}
        onClick={() => navigate(`/library/${material.id}`)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${typeStyles[type]}`}>{type}</span>
              <StatusBadge status={status} />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2">{material.title}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 flex items-center gap-1">
              <BookOpen className="h-4 w-4" />
              {material.module}
            </p>
          </div>
          <span className="px-2 py-1 rounded-full text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">{year}</span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar name={getUploaderName(material.uploadedBy)} src={material?.uploadedBy?.avatar} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-900 dark:text-white truncate">{getUploaderName(material.uploadedBy)}</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">{getUploadDate(material)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 text-xs text-gray-600 dark:text-gray-400" title={`${averageRating.toFixed(1)} (${totalRatingCount} ratings)`}>
              <Star className={`h-3.5 w-3.5 ${totalRatingCount > 0 ? 'text-amber-500 fill-current' : 'text-gray-300 dark:text-gray-600'}`} />
              <span>{totalRatingCount > 0 ? averageRating.toFixed(1) : '0.0'}</span>
              <span>({totalRatingCount})</span>
            </div>
            <div className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1">
              <Download className="h-3.5 w-3.5" />
              {displayDownloadCount}
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={onDownload}
              disabled={!verifiedForDownload}
              title={!verifiedForDownload ? 'This material must be verified before downloading' : 'Download material'}
            >
              Download
            </Button>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 h-full cursor-pointer transition-shadow hover:shadow-lg ${borderClass}`}
      onClick={() => navigate(`/library/${material.id}`)}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${typeStyles[type]}`}>{type}</span>
        <StatusBadge status={status} />
      </div>

      <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-white line-clamp-2 min-h-[3rem]">{material.title}</h3>

      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
        <BookOpen className="h-4 w-4" />
        {material.module}
      </p>

      <div className="mt-2">
        <span className="px-2 py-1 rounded-full text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">{year}</span>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar name={getUploaderName(material.uploadedBy)} src={material?.uploadedBy?.avatar} size="sm" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-900 dark:text-white truncate">{getUploaderName(material.uploadedBy)}</p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">{getUploadDate(material)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 text-xs text-gray-600 dark:text-gray-400" title={`${averageRating.toFixed(1)} (${totalRatingCount} ratings)`}>
            <Star className={`h-3.5 w-3.5 ${totalRatingCount > 0 ? 'text-amber-500 fill-current' : 'text-gray-300 dark:text-gray-600'}`} />
            <span>{totalRatingCount > 0 ? averageRating.toFixed(1) : '0.0'}</span>
            <span>({totalRatingCount})</span>
          </div>
          <div className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1">
            <Download className="h-3.5 w-3.5" />
            {displayDownloadCount}
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={onDownload}
            disabled={!verifiedForDownload}
            title={!verifiedForDownload ? 'This material must be verified before downloading' : 'Download material'}
          >
            Download
          </Button>
        </div>
      </div>
    </motion.div>
  )
}
