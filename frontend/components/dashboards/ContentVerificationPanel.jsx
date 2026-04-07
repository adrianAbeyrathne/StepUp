import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileText,
  Search,
  Filter,
  CheckCircle,
  X,
  Eye,
  Clock,
  AlertCircle,
  TrendingUp,
} from 'lucide-react'
import { Button } from '../ui/Button'
import { useNavigate } from 'react-router-dom'
import { mockMaterials } from '../../data/mockData'

function getUploaderName(uploadedBy) {
  if (!uploadedBy) return 'Unknown User'
  if (typeof uploadedBy === 'string') return uploadedBy
  return uploadedBy.fullName || uploadedBy.name || uploadedBy.email || 'Unknown User'
}

export function ContentVerificationPanel() {
  const navigate = useNavigate()
  const [selectedMaterial, setSelectedMaterial] = useState(null)
  const [verificationNotes, setVerificationNotes] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')

  // Filter materials
  const filteredMaterials = mockMaterials.filter((material) => {
    const statusMatch =
      filterStatus === 'all' ||
      (filterStatus === 'pending' && material.status === 'pending') ||
      (filterStatus === 'under-review' && material.status === 'under-review') ||
      (filterStatus === 'verified' && material.status === 'verified') ||
      (filterStatus === 'rejected' && material.status === 'rejected')

    const typeMatch =
      filterType === 'all' || material.contentType === filterType

    const searchMatch =
      searchTerm === '' ||
      material.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getUploaderName(material.uploadedBy).toLowerCase().includes(searchTerm.toLowerCase())

    return statusMatch && typeMatch && searchMatch
  })

  const pendingCount = mockMaterials.filter(
    (m) => m.status === 'pending' || m.status === 'under-review'
  ).length

  const handleApprove = () => {
    if (selectedMaterial) {
      // Update would go to backend
      alert(`Material "${selectedMaterial.title}" approved!`)
      setSelectedMaterial(null)
      setVerificationNotes('')
    }
  }

  const handleReject = () => {
    if (selectedMaterial && verificationNotes) {
      // Update would go to backend
      alert(`Material "${selectedMaterial.title}" rejected!`)
      setSelectedMaterial(null)
      setVerificationNotes('')
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      verified: { bg: 'bg-emerald-100', text: 'text-emerald-700 dark:text-emerald-400', label: 'Verified' },
      rejected: { bg: 'bg-red-100', text: 'text-red-700 dark:text-red-400', label: 'Rejected' },
      pending: { bg: 'bg-amber-100', text: 'text-amber-700 dark:text-amber-400', label: 'Pending' },
      'under-review': { bg: 'bg-blue-100', text: 'text-blue-700 dark:text-blue-400', label: 'Under Review' },
    }
    const badge = badges[status] || badges.pending
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badge.bg} dark:${badge.bg.replace('100', '900/30')} ${badge.text}`}>
        {badge.label}
      </span>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
          Content Verification Panel 📋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Review and approve educational materials before they're published.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-2">
            <Clock className="h-5 w-5 text-amber-600" />
            <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              Pending Review
            </h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {pendingCount}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              Verified
            </h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {mockMaterials.filter((m) => m.status === 'verified').length}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              Rejected
            </h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {mockMaterials.filter((m) => m.status === 'rejected').length}
          </p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Materials List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search materials..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex gap-3 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
                  Status
                </label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="under-review">Under Review</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
                  Content Type
                </label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">All Types</option>
                  <option value="Note">Notes</option>
                  <option value="Past Paper">Past Papers</option>
                  <option value="Summary">Summaries</option>
                  <option value="Recording">Recordings</option>
                </select>
              </div>
            </div>
          </div>

          {/* Materials List */}
          <div className="space-y-3">
            {filteredMaterials.length > 0 ? (
              <AnimatePresence>
                {filteredMaterials.map((material, index) => (
                  <motion.div
                    key={material.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.05 }}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedMaterial?.id === material.id
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-primary-300'
                    }`}
                    onClick={() => setSelectedMaterial(material)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="h-5 w-5 text-gray-400 flex-shrink-0" />
                          <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                            {material.title}
                          </h3>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            By <span className="font-medium">{getUploaderName(material.uploadedBy)}</span>
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            {material.module} • {material.contentType} • Uploaded{' '}
                            {Math.floor(Math.random() * 7) + 1} days ago
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {getStatusBadge(material.status)}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`/material/${material.id}`)
                          }}
                          className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                        >
                          <Eye className="h-4 w-4 text-gray-500" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 dark:text-gray-400">
                  No materials match your filters
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Review Panel */}
        <div className="space-y-4">
          {selectedMaterial ? (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 sticky top-[100px]"
            >
              <div className="mb-4">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  Review Material
                </h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Title:</span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {selectedMaterial.title}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Uploaded by:</span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {getUploaderName(selectedMaterial.uploadedBy)}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Type:</span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {selectedMaterial.contentType}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Module:</span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {selectedMaterial.module}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Status:</span>
                    <div className="mt-1">
                      {getStatusBadge(selectedMaterial.status)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Verification Notes
                </label>
                <textarea
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                  placeholder="Add notes about this material..."
                  rows="4"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                />
              </div>

              <div className="flex gap-3 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <Button
                  variant="secondary"
                  leftIcon={<X className="h-4 w-4" />}
                  onClick={handleReject}
                  disabled={!verificationNotes}
                  className={!verificationNotes ? 'opacity-50 cursor-not-allowed' : ''}
                >
                  Reject
                </Button>
                <Button
                  leftIcon={<CheckCircle className="h-4 w-4" />}
                  onClick={handleApprove}
                >
                  Approve
                </Button>
              </div>
            </motion.div>
          ) : (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 text-center text-gray-500 dark:text-gray-400">
              <p>Select a material to review</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
