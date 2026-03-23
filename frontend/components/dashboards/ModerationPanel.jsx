import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertTriangle,
  Search,
  MessageCircle,
  Trash2,
  RotateCcw,
  Ban,
  Eye,
  Clock,
  User,
} from 'lucide-react'
import { Button } from '../ui/Button'
import { useNavigate } from 'react-router-dom'
import { mockReports, mockMaterials } from '../../data/mockData'

export function ModerationPanel() {
  const navigate = useNavigate()
  const [selectedReport, setSelectedReport] = useState(null)
  const [moderationAction, setModerationAction] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterReason, setFilterReason] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')

  // Filter reports
  const filteredReports = mockReports.filter((report) => {
    const statusMatch =
      filterStatus === 'all' ||
      (filterStatus === 'pending' && report.status === 'pending') ||
      (filterStatus === 'resolved' && report.status === 'resolved') ||
      (filterStatus === 'dismissed' && report.status === 'dismissed')

    const reasonMatch =
      filterReason === 'all' || report.reason === filterReason

    const searchMatch =
      searchTerm === '' ||
      report.materialTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.reportedBy.toLowerCase().includes(searchTerm.toLowerCase())

    return statusMatch && reasonMatch && searchMatch
  })

  const handleApproveReport = () => {
    if (selectedReport) {
      alert(`Content action taken: ${moderationAction}`)
      setSelectedReport(null)
      setModerationAction('')
    }
  }

  const handleDismissReport = () => {
    if (selectedReport) {
      alert(`Report dismissed`)
      setSelectedReport(null)
      setModerationAction('')
    }
  }

  const getReasonColor = (reason) => {
    const colors = {
      'Inappropriate Content': 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
      'Copyright Violation': 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
      'Spam': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
      'Misleading': 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
      'Other': 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
    }
    return colors[reason] || colors['Other']
  }

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
      resolved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
      dismissed: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
    }
    return colors[status] || colors.pending
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
          Moderation Panel 🛡️
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Review and resolve reported content and user violations.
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
              Pending Reports
            </h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {mockReports.filter((r) => r.status === 'pending').length}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              Total Reports
            </h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {mockReports.length}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-2">
            <Eye className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              Resolved
            </h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {mockReports.filter((r) => r.status === 'resolved').length}
          </p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Reports List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search reports..."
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
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>

              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
                  Reason
                </label>
                <select
                  value={filterReason}
                  onChange={(e) => setFilterReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">All Reasons</option>
                  <option value="Inappropriate Content">Inappropriate Content</option>
                  <option value="Copyright Violation">Copyright Violation</option>
                  <option value="Spam">Spam</option>
                  <option value="Misleading">Misleading</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Reports List */}
          <div className="space-y-3">
            {filteredReports.length > 0 ? (
              <AnimatePresence>
                {filteredReports.map((report, index) => (
                  <motion.div
                    key={report.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.05 }}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedReport?.id === report.id
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-red-300'
                    }`}
                    onClick={() => setSelectedReport(report)}
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                            {report.materialTitle}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Reported by <span className="font-medium">{report.reportedBy}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(report.status)}`}>
                          {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${getReasonColor(report.reason)}`}>
                        {report.reason}
                      </span>
                    </div>

                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 line-clamp-2">
                      {report.description}
                    </p>
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : (
              <div className="text-center py-12">
                <AlertTriangle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 dark:text-gray-400">
                  No reports match your filters
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Action Panel */}
        <div className="space-y-4">
          {selectedReport ? (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 sticky top-[100px]"
            >
              <div className="mb-4">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  Report Details
                </h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Material:</span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {selectedReport.materialTitle}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Reported by:</span>
                    <p className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                      <User className="h-4 w-4" />
                      {selectedReport.reportedBy}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Reason:</span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {selectedReport.reason}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Description:</span>
                    <p className="text-gray-900 dark:text-white mt-1">
                      {selectedReport.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Action
                </label>
                <select
                  value={moderationAction}
                  onChange={(e) => setModerationAction(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 mb-4"
                >
                  <option value="">Select action...</option>
                  <option value="delete">Delete Content</option>
                  <option value="hide">Hide Content</option>
                  <option value="warn">Warn User</option>
                  <option value="suspend">Suspend User</option>
                  <option value="ban">Ban User</option>
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <Button
                  leftIcon={<Trash2 className="h-4 w-4" />}
                  onClick={handleApproveReport}
                  disabled={!moderationAction}
                  className={!moderationAction ? 'opacity-50 cursor-not-allowed' : ''}
                >
                  Take Action
                </Button>
                <Button
                  variant="secondary"
                  leftIcon={<RotateCcw className="h-4 w-4" />}
                  onClick={handleDismissReport}
                >
                  Dismiss Report
                </Button>
              </div>
            </motion.div>
          ) : (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 text-center text-gray-500 dark:text-gray-400">
              <p>Select a report to take action</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
