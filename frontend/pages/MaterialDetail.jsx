import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  Download,
  Share2,
  Flag,
  Star,
  FileText,
  ShieldCheck,
  FileX,
  BookOpen,
  Calendar,
  Tag,
  Paperclip,
  Clock,
  Upload,
  X,
  AlertCircle,
} from 'lucide-react'
import { mockMaterials } from '../data/mockData'
import { StatusBadge } from '../components/materials/StatusBadge'
import { Button } from '../components/ui/Button'
import { Avatar } from '../components/ui/Avatar'
import { downloadFromDataUrl, downloadFile } from '../utils/fileDownload'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../context/AuthContext'

// Toast notification component
function Toast({ message, type = 'success', visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className={`fixed top-4 right-4 px-4 py-3 rounded-lg text-white z-50 ${
            type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500'
          }`}
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Information Card Component
function InfoCard({ icon: Icon, title, value }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
          <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <p className="text-xs uppercase text-gray-500 dark:text-gray-400 font-medium">
            {title}
          </p>
          <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">
            {value}
          </p>
        </div>
      </div>
    </div>
  )
}

// Inline Report Form Component
function InlineReportForm({ materialId, onSubmitted, onCancel }) {
  const [reason, setReason] = useState('')
  const [comments, setComments] = useState('')
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = () => {
    const newErrors = {}
    if (!reason) newErrors.reason = 'Please select a reason for reporting'
    if (comments && comments.length < 10)
      newErrors.comments = 'Comment must be at least 10 characters'
    if (comments && comments.length > 300)
      newErrors.comments = 'Comment must not exceed 300 characters'

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setIsSubmitting(true)
    setTimeout(() => {
      try {
        let reported = []
        try {
          const raw = localStorage.getItem('reportedMaterials')
          reported = raw ? JSON.parse(raw) : []
        } catch {
          reported = []
        }
        if (!Array.isArray(reported)) reported = []
        reported.push(materialId)
        localStorage.setItem('reportedMaterials', JSON.stringify(reported))
      } catch {
        // Fail silently
      }
      setIsSubmitting(false)
      onSubmitted()
    }, 500)
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800 p-4 space-y-4"
    >
      <div>
        <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
          Reason for Reporting *
        </label>
        <select
          value={reason}
          onChange={(e) => {
            setReason(e.target.value)
            setErrors(prev => ({ ...prev, reason: '' }))
          }}
          className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 dark:text-white"
        >
          <option value="">Select a reason...</option>
          <option value="incorrect-content">Incorrect Content</option>
          <option value="inappropriate">Inappropriate</option>
          <option value="duplicate">Duplicate</option>
          <option value="copyright">Copyright Issue</option>
          <option value="other">Other</option>
        </select>
        {errors.reason && (
          <p className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.reason}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
          Comments (Optional)
        </label>
        <textarea
          value={comments}
          onChange={(e) => {
            setComments(e.target.value)
            setErrors(prev => ({ ...prev, comments: '' }))
          }}
          placeholder="Provide details about your report..."
          maxLength={300}
          rows={3}
          className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 dark:text-white resize-none"
        />
        <div className="flex justify-between items-center mt-1">
          {errors.comments && (
            <p className="text-red-600 dark:text-red-400 text-sm">{errors.comments}</p>
          )}
          <p className={`text-xs ${comments.length > 270 ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'}`}>
            {comments.length}/300
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          variant="primary"
          size="sm"
          onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Submitting...' : 'Submit Report'}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
      </div>
    </motion.div>
  )
}

// Inline Version Upload Form Component
function InlineVersionUploadForm({ materialId, currentFileName, onVersionUpload, onCancel }) {
  const [file, setFile] = useState(null)
  const [fileName, setFileName] = useState('')
  const [changelog, setChangelog] = useState('')
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const allowedExtensions = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.mp4', '.png', '.jpg', '.jpeg']
  const maxFileSize = 10 * 1024 * 1024 // 10MB

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      const ext = '.' + selectedFile.name.split('.').pop().toLowerCase()
      const newErrors = { ...errors }
      
      if (!allowedExtensions.includes(ext)) {
        newErrors.file = 'Invalid file type. Allowed: PDF, DOC, DOCX, PPT, PPTX, MP4, PNG, JPG, JPEG'
      } else if (selectedFile.size > maxFileSize) {
        newErrors.file = 'File size exceeds 10MB limit'
      } else {
        newErrors.file = ''
      }

      if (selectedFile.name === currentFileName) {
        newErrors.fileName = 'This appears to be the same file. Please upload an updated version.'
      } else {
        newErrors.fileName = ''
      }

      setFile(selectedFile)
      setFileName(selectedFile.name)
      setErrors(newErrors)
    }
  }

  const handleSubmit = () => {
    const newErrors = {}
    
    if (!file) newErrors.file = 'Please select a file'
    if (!changelog) newErrors.changelog = 'Changelog is required'
    else if (changelog.length < 10) newErrors.changelog = 'Changelog must be at least 10 characters'
    else if (changelog.length > 300) newErrors.changelog = 'Changelog must not exceed 300 characters'

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setIsSubmitting(true)
    setTimeout(() => {
      try {
        // This would normally upload the file and update version history
        // For now, we'll just increment the version and save to localStorage
        const uploaded = JSON.parse(localStorage.getItem('uploadedMaterials') || '[]')
        const material = Array.isArray(uploaded) ? uploaded.find(m => m.id === materialId) : null
        
        if (material) {
          material.version = (material.version || 1) + 1
          if (!material.versions) material.versions = []
          material.versions.unshift({
            versionNumber: material.version,
            changelog,
            uploadedBy: 'Current User',
            uploadDate: new Date().toLocaleDateString('en-GB'),
            fileSize: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
          })
          localStorage.setItem('uploadedMaterials', JSON.stringify(uploaded))
        }
      } catch {
        // Fail silently
      }
      
      setIsSubmitting(false)
      onVersionUpload()
    }, 500)
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 p-4 space-y-4"
    >
      <div>
        <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
          Select File *
        </label>
        <label className="cursor-pointer inline-block">
          <div className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            <input
              type="file"
              onChange={handleFileChange}
              accept={allowedExtensions.join(',')}
              className="hidden"
            />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {fileName || 'Choose file...'}
            </span>
          </div>
        </label>
        {errors.file && (
          <p className="text-red-600 dark:text-red-400 text-sm mt-1">{errors.file}</p>
        )}
        {errors.fileName && (
          <p className="text-amber-600 dark:text-amber-400 text-sm mt-1">{errors.fileName}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
          Changelog *
        </label>
        <textarea
          value={changelog}
          onChange={(e) => {
            setChangelog(e.target.value)
            setErrors(prev => ({ ...prev, changelog: '' }))
          }}
          placeholder="Describe what changed in this version..."
          maxLength={300}
          rows={3}
          className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white resize-none"
        />
        <div className="flex justify-between items-center mt-1">
          {errors.changelog && (
            <p className="text-red-600 dark:text-red-400 text-sm">{errors.changelog}</p>
          )}
          <p className={`text-xs ${changelog.length > 270 ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'}`}>
            {changelog.length}/300
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          variant="primary"
          size="sm"
          onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Uploading...' : 'Upload Version'}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
      </div>
    </motion.div>
  )
}

export function MaterialDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin, isTutor, isRep, currentUser } = useAuth()
  const [material, setMaterial] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isReportFormOpen, setIsReportFormOpen] = useState(false)
  const [isVersionFormOpen, setIsVersionFormOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastType, setToastType] = useState('success')
  const [showToast, setShowToast] = useState(false)
  const [downloadCount, setDownloadCount] = useState(0)
  const [isReported, setIsReported] = useState(false)
  const [reportedMaterials, setReportedMaterials] = useState([])

  const loadMaterial = () => {
    try {
      let saved = []
      try {
        const raw = localStorage.getItem('uploadedMaterials')
        if (raw) {
          const parsed = JSON.parse(raw)
          saved = Array.isArray(parsed) ? parsed : []
        }
      } catch {
        saved = []
      }

      const mock = Array.isArray(mockMaterials) ? mockMaterials : []
      const allMaterials = [...saved, ...mock]
      return allMaterials.find((m) => m && (m.id === id || m.id === parseInt(id, 10))) || null
    } catch {
      return null
    }
  }

  useEffect(() => {
    const m = loadMaterial()
    setMaterial(m)
    setLoading(false)
    setDownloadCount(m?.downloadCount || 0)

    try {
      const reported = JSON.parse(localStorage.getItem('reportedMaterials') || '[]')
      setReportedMaterials(Array.isArray(reported) ? reported : [])
      if (Array.isArray(reported) && m) {
        setIsReported(reported.includes(m.id))
      }
    } catch {
      setReportedMaterials([])
    }
  }, [id])

  const showToastMessage = (message, type = 'success') => {
    setToastMessage(message)
    setToastType(type)
    setShowToast(true)
    setTimeout(() => setShowToast(false), 3000)
  }

  const handleDownload = () => {
    if (!material?.id) {
      showToastMessage('Download unavailable — file information is missing', 'error')
      return
    }
    
    try {
      // Try to get file from localStorage
      const fileDataUrl = localStorage.getItem(`fileData_${material.id}`)
      
      if (!fileDataUrl) {
        showToastMessage('❌ File not found in storage', 'error')
        return
      }

      // Trigger the download
      downloadFromDataUrl(fileDataUrl, material.fileName || 'download')
      showToastMessage(`✅ Downloading ${material.fileName || 'file'}...`, 'success')

      // Increment download count
      const newCount = downloadCount + 1
      setDownloadCount(newCount)

      try {
        const uploaded = JSON.parse(localStorage.getItem('uploadedMaterials') || '[]')
        const idx = Array.isArray(uploaded) ? uploaded.findIndex(m => m.id === material.id) : -1
        if (idx >= 0) {
          uploaded[idx].downloadCount = newCount
          localStorage.setItem('uploadedMaterials', JSON.stringify(uploaded))
        }
      } catch (err) {
        console.error('Error updating download count:', err)
      }
    } catch (error) {
      console.error('Download error:', error)
      showToastMessage('❌ Download failed. Please try again.', 'error')
    }
  }

  const handleReportSubmitted = () => {
    setIsReportFormOpen(false)
    setIsReported(true)
    showToastMessage('Report submitted. Our team will review this.', 'success')
  }

  const handleVersionUploaded = () => {
    setIsVersionFormOpen(false)
    const m = loadMaterial()
    setMaterial(m)
    showToastMessage('New version uploaded successfully!', 'success')
  }

  const isUploader = currentUser && material?.uploadedBy &&
    (currentUser.fullName === (material.uploadedBy?.name || material.uploadedBy?.fullName) ||
     currentUser.email === material.uploadedBy?.email)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!material) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="bg-red-100 dark:bg-red-900/20 p-6 rounded-full mb-6">
          <FileX className="h-16 w-16 text-red-600 dark:text-red-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Material Not Found
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md">
          This material may have been removed or the link is invalid.
        </p>
        <Button onClick={() => navigate('/library')}>
          Back to Library
        </Button>
      </div>
    )
  }

  const safeMaterial = {
    id: material?.id || '',
    title: material?.title || 'Untitled Material',
    description: material?.description || 'No description provided.',
    module: material?.module || 'Unknown Module',
    year: material?.year || '',
    topic: material?.topic || '',
    contentType: material?.contentType || 'Notes',
    fileName: material?.fileName || 'file',
    fileSize: material?.fileSize || 'N/A',
    uploadedBy: material?.uploadedBy?.name || material?.uploadedBy || 'Unknown',
    uploaderRole: material?.uploadedBy?.role || 'Student',
    uploaderAvatar: material?.uploadedBy?.avatar,
    uploaderTrustScore: material?.uploadedBy?.trustScore,
    status: material?.status || 'Pending Verification',
    uploadDate: material?.uploadDate || new Date().toLocaleDateString('en-GB'),
    version: material?.version || 1,
    versions: Array.isArray(material?.versions) ? material.versions : [],
    downloadCount: downloadCount,
    rating: material?.rating || 0,
    ratingCount: material?.ratingCount || 0,
  }

  // Get related materials from same module
  const allMaterials = (() => {
    try {
      const uploaded = JSON.parse(localStorage.getItem('uploadedMaterials') || '[]')
      return Array.isArray(uploaded) ? [...uploaded, ...mockMaterials] : mockMaterials
    } catch {
      return mockMaterials
    }
  })()

  const relatedMaterials = allMaterials
    .filter(m => m?.id !== material.id && m?.module === material.module)
    .slice(0, 3)

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <Toast message={toastMessage} type={toastType} visible={showToast} />

      {/* Back Button */}
      <Button
        variant="ghost"
        leftIcon={<ArrowLeft className="h-4 w-4" />}
        onClick={() => navigate('/library')}
      >
        Back to Library
      </Button>

      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
        <button
          onClick={() => navigate('/library')}
          className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          Library
        </button>
        <span>/</span>
        <span className="text-gray-500 dark:text-gray-400">{safeMaterial.module}</span>
        <span>/</span>
        <span className="truncate text-gray-900 dark:text-white font-medium">{safeMaterial.title}</span>
      </nav>

      {/* Header Section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <div className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                  {safeMaterial.contentType}
                </span>
              </div>
              <StatusBadge status={safeMaterial.status} />
              <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">
                Version {safeMaterial.version}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
              {safeMaterial.title}
            </h1>
            <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-2">
                <Avatar
                  name={safeMaterial.uploadedBy}
                  src={safeMaterial.uploaderAvatar}
                  size="sm"
                />
                <span>{safeMaterial.uploadedBy}</span>
              </div>
              <span>•</span>
              <span>{safeMaterial.uploadDate}</span>
              <span>•</span>
              <span className="text-yellow-500 font-medium">★ {safeMaterial.rating}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" leftIcon={<Share2 className="h-4 w-4" />}>
              Share
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Information Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <InfoCard icon={BookOpen} title="Module" value={safeMaterial.module} />
            <InfoCard icon={Calendar} title="Year" value={safeMaterial.year || 'N/A'} />
            <InfoCard icon={Tag} title="Topic" value={safeMaterial.topic || 'N/A'} />
            <InfoCard icon={FileText} title="Type" value={safeMaterial.contentType} />
            <InfoCard icon={Paperclip} title="File" value={`${safeMaterial.fileName}`} />
            <InfoCard icon={Clock} title="Size" value={safeMaterial.fileSize} />
          </div>

          {/* Description */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Description
            </h3>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
              {safeMaterial.description}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
            <div className="flex flex-wrap gap-3">
              <Button
                variant="primary"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={handleDownload}
              >
                Download ({safeMaterial.fileSize})
              </Button>
              <Button
                variant={isReported ? 'secondary' : 'ghost'}
                leftIcon={<Flag className="h-4 w-4" />}
                onClick={() => {
                  if (!isReported) {
                    setIsReportFormOpen(!isReportFormOpen)
                  }
                }}
                disabled={isReported}
                className={isReported ? '' : 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20'}
              >
                {isReported ? 'Already Reported' : 'Report'}
              </Button>
              {isUploader && (
                <Button
                  variant="ghost"
                  leftIcon={<Upload className="h-4 w-4" />}
                  onClick={() => setIsVersionFormOpen(!isVersionFormOpen)}
                  className="text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20"
                >
                  Upload New Version
                </Button>
              )}
            </div>

            {/* Report Form */}
            <AnimatePresence>
              {isReportFormOpen && (
                <InlineReportForm
                  materialId={safeMaterial.id}
                  onSubmitted={handleReportSubmitted}
                  onCancel={() => setIsReportFormOpen(false)}
                />
              )}
            </AnimatePresence>

            {/* Version Upload Form */}
            <AnimatePresence>
              {isVersionFormOpen && (
                <InlineVersionUploadForm
                  materialId={safeMaterial.id}
                  currentFileName={safeMaterial.fileName}
                  onVersionUpload={handleVersionUploaded}
                  onCancel={() => setIsVersionFormOpen(false)}
                />
              )}
            </AnimatePresence>

            {isReported && !isReportFormOpen && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  You have already reported this material. Our team will review it soon.
                </p>
              </div>
            )}
          </div>

          {/* Version History */}
          {safeMaterial.versions.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Version History
              </h3>
              <div className="space-y-3">
                {safeMaterial.versions.map((version, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className={`border-l-4 rounded-lg p-4 ${
                      idx === 0
                        ? 'border-l-blue-500 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-l-gray-300 dark:border-l-gray-600 bg-gray-50 dark:bg-gray-700/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-gray-900 dark:text-white">
                            Version {version.versionNumber || idx + 1}
                          </span>
                          {idx === 0 && (
                            <span className="px-2 py-0.5 text-xs bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 rounded font-medium">
                              Latest
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          {version.changelog || 'Initial upload'}
                        </p>
                        <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-500">
                          <span>By {version.uploadedBy || 'Unknown'}</span>
                          <span>•</span>
                          <span>{version.uploadDate || 'Unknown date'}</span>
                          {version.fileSize && (
                            <>
                              <span>•</span>
                              <span>{version.fileSize}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Download className="h-3 w-3" />}
                        className="text-xs"
                      >
                        Download
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Related Materials */}
          {relatedMaterials.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                More from {safeMaterial.module}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3">
                {relatedMaterials.map((mat, idx) => (
                  <motion.div
                    key={mat.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    onClick={() => navigate(`/library/${mat.id}`)}
                    className="p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                  >
                    <p className="font-medium text-gray-900 dark:text-white text-sm line-clamp-1">
                      {mat.title}
                    </p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-gray-500 dark:text-gray-400">
                      <StatusBadge status={mat.status} />
                      <span className="text-yellow-500">★ {mat.rating || 0}</span>
                      <span className="flex items-center gap-1">
                        <Download className="h-3 w-3" />
                        {mat.downloadCount || 0}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Uploader Info */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-4">
              Uploaded By
            </h3>
            <div className="flex items-center gap-3 mb-4">
              <Avatar
                name={safeMaterial.uploadedBy}
                src={safeMaterial.uploaderAvatar}
                size="md"
              />
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">
                  {safeMaterial.uploadedBy}
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400 capitalize">
                  {safeMaterial.uploaderRole}
                </p>
                {safeMaterial.uploaderTrustScore && (
                  <div className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 mt-1">
                    <ShieldCheck className="h-3 w-3" />
                    Trust: {safeMaterial.uploaderTrustScore}
                  </div>
                )}
              </div>
            </div>
            <Button variant="secondary" className="w-full" size="sm">
              View Profile
            </Button>
          </div>

          {/* Stats */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">
              Statistics
            </h3>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Downloads</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {safeMaterial.downloadCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Rating</p>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {safeMaterial.rating}
                </p>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  ({safeMaterial.ratingCount} ratings)
                </span>
              </div>
            </div>
          </div>

          {/* Rating Control */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <p className="text-sm font-medium text-gray-900 dark:text-white mb-3">
              Rate this material
            </p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  className="text-gray-300 hover:text-yellow-400 transition-colors"
                >
                  <Star className="h-5 w-5" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
