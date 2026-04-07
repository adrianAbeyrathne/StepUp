import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, CheckCircle, Search, Trash2 } from 'lucide-react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { StatusBadge } from '../components/materials/StatusBadge'
import { showToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import { addNotification } from '../utils/notificationHelper'
import {
  decrementUploaderTrust,
  getCombinedMaterials,
  getCurrentUser,
  getUserDisplayName,
  getRegisteredUsers,
  getReports,
  markMaterialRemoved,
  normalizeStatus,
  resolveReport,
  setMaterialHidden,
  setMaterialStatus,
  setRegisteredUsers,
} from '../utils/contentWorkflow'

const TABS = [
  { id: 'pending', label: 'Pending Verification' },
  { id: 'reported', label: 'Reported Content' },
  { id: 'all', label: 'All Materials' },
  { id: 'users', label: 'All Users' },
]

const ROLE_OPTIONS = ['student', 'tutor', 'admin']
const STATUS_OPTIONS = ['Pending Verification', 'Verified', 'Rejected', 'Under Review', 'Flagged']

function trustBadgeMeta(score) {
  if (score >= 80) return { label: 'High', variant: 'success' }
  if (score >= 50) return { label: 'Medium', variant: 'warning' }
  return { label: 'Low', variant: 'danger' }
}

function formatDate(value) {
  if (!value) return '-'
  const d = new Date(value)
  if (!Number.isNaN(d.getTime())) return d.toLocaleDateString('en-GB')
  return value
}

function userMatchesMaterial(user, material) {
  const uploaderName = getUserDisplayName(material?.uploadedBy)
  const directId = material?.uploaderId || material?.uploadedById
  if (directId && user?.id?.toString() === directId?.toString()) return true
  return getUserDisplayName(user).toLowerCase() === uploaderName.toLowerCase()
}

export function AdminModeration() {
  const navigate = useNavigate()
  const location = useLocation()
  const { currentUser, isAdmin, isLoading } = useAuth()

  const [activeTab, setActiveTab] = useState('pending')
  const [materials, setMaterials] = useState([])
  const [reports, setReports] = useState([])
  const [users, setUsers] = useState([])
  const [rejectReasonById, setRejectReasonById] = useState({})
  const [openRejectById, setOpenRejectById] = useState({})
  const [rejectErrorById, setRejectErrorById] = useState({})
  const [materialSearch, setMaterialSearch] = useState('')
  const [materialStatusFilter, setMaterialStatusFilter] = useState('All')

  const reload = () => {
    setMaterials(
      getCombinedMaterials({ includeHidden: true }).map((item) => ({
        ...item,
        status: normalizeStatus(item.status),
      })),
    )
    setReports(getReports())
    setUsers(getRegisteredUsers())
  }

  useEffect(() => {
    if (isLoading) return
    if (!isAdmin) {
      showToast('Access denied. Admins only.', 'error')
      navigate('/dashboard', { replace: true })
      return
    }
    reload()
  }, [isAdmin, isLoading, navigate])

  useEffect(() => {
    if (!location.state || typeof location.state !== 'object') return

    const { activeTab: nextTab, materialStatusFilter: nextFilter } = location.state
    if (nextTab && TABS.some((tab) => tab.id === nextTab)) {
      setActiveTab(nextTab)
    }

    if (nextFilter && STATUS_OPTIONS.includes(nextFilter)) {
      setMaterialStatusFilter(nextFilter)
    }

    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  const pendingMaterials = useMemo(
    () => materials.filter((item) => item.status === 'Pending Verification'),
    [materials],
  )

  const reportedPending = useMemo(
    () => reports.filter((item) => (item.status || 'pending') === 'pending'),
    [reports],
  )

  const filteredAllMaterials = useMemo(() => {
    const query = materialSearch.trim().toLowerCase()
    return materials.filter((material) => {
      if (materialStatusFilter !== 'All' && normalizeStatus(material.status) !== materialStatusFilter) return false
      if (!query) return true
      const title = (material.title || '').toLowerCase()
      const module = (material.module || '').toLowerCase()
      return title.includes(query) || module.includes(query)
    })
  }, [materials, materialSearch, materialStatusFilter])

  const notifyUploader = (material, payload) => {
    const allUsers = getRegisteredUsers()
    const directId = material?.uploaderId || material?.uploadedById
    const uploaderName = getUserDisplayName(material?.uploadedBy)
    const matched = allUsers.find((user) => {
      if (directId && user.id?.toString() === directId?.toString()) return true
      return getUserDisplayName(user).toLowerCase() === uploaderName.toLowerCase()
    })
    if (!matched?.id) return
    addNotification(matched.id, payload.title, payload.message, payload.type, `/library/${material?.id}`)
  }

  const handleVerify = (material) => {
    setMaterialStatus(material.id, 'Verified', {
      verifiedBy: currentUser?.fullName || currentUser?.name || 'Admin',
      verifiedDate: new Date().toLocaleDateString('en-GB'),
      rejectionReason: '',
    })
    notifyUploader(material, {
      title: 'Material Verified ✓',
      message: `Your material '${material.title}' has been verified by ${currentUser?.fullName || currentUser?.name || 'Admin'} and is now available to students.`,
      type: 'verified',
    })
    showToast('Material verified successfully!', 'success')
    reload()
  }

  const handleUnderReview = (material) => {
    setMaterialStatus(material.id, 'Under Review')
    showToast('Material marked as Under Review', 'info')
    reload()
  }

  const handleReject = (material) => {
    const reason = (rejectReasonById[material.id] || '').trim()
    if (reason.length < 10 || reason.length > 300) {
      setRejectErrorById((prev) => ({ ...prev, [material.id]: 'Please provide a reason for rejection' }))
      return
    }

    setMaterialStatus(material.id, 'Rejected', { rejectionReason: reason })
    notifyUploader(material, {
      title: 'Material Rejected',
      message: `Your material '${material.title}' was rejected. Reason: ${reason}. Please review and re-upload.`,
      type: 'rejected',
    })
    showToast('Material rejected.', 'info')
    setOpenRejectById((prev) => ({ ...prev, [material.id]: false }))
    setRejectErrorById((prev) => ({ ...prev, [material.id]: '' }))
    reload()
  }

  const handleApproveReport = (report) => {
    setMaterialHidden(report.materialId, false)
    resolveReport(report.id, 'resolved')
    showToast('Content approved and kept.', 'success')
    reload()
  }

  const handleHideReport = (report) => {
    setMaterialHidden(report.materialId, true)
    resolveReport(report.id, 'resolved')
    showToast('Content hidden from library.', 'info')
    reload()
  }

  const handleRemoveReport = (report) => {
    if (!window.confirm('Remove this material permanently?')) return

    const material = materials.find((item) => item.id?.toString() === report.materialId?.toString())
    markMaterialRemoved(report.materialId)

    if (material) {
      decrementUploaderTrust(material, 10)
      const matchedUser = getRegisteredUsers().find((user) => userMatchesMaterial(user, material))
      if (matchedUser?.id) {
        addNotification(
          matchedUser.id,
          'Material Removed',
          `Your material '${material.title}' was removed due to a violation report.`,
          'rejected',
          '/library',
        )
      }
    }

    resolveReport(report.id, 'resolved')
    showToast('Content removed permanently.', 'success')
    reload()
  }

  const handleStatusChange = (material, nextStatus) => {
    setMaterialStatus(material.id, nextStatus)
    const normalized = normalizeStatus(nextStatus)

    notifyUploader(material, {
      title: `Material Status Updated: ${normalized}`,
      message: `Your material '${material.title}' status was updated to ${normalized} by ${currentUser?.fullName || currentUser?.name || 'Admin'}.`,
      type: normalized === 'Verified' ? 'verified' : normalized === 'Rejected' ? 'rejected' : 'general',
    })

    showToast(`Status updated to ${nextStatus}`, 'success')
    reload()
  }

  const handleDeleteMaterial = (material) => {
    if (!window.confirm('Remove this material permanently?')) return
    markMaterialRemoved(material.id)
    showToast('Material removed successfully.', 'success')
    reload()
  }

  const handleUserRoleChange = (userId, nextRole) => {
    const nextUsers = users.map((user) =>
      user.id?.toString() === userId?.toString() ? { ...user, role: nextRole } : user,
    )
    setRegisteredUsers(nextUsers)

    if (currentUser?.id?.toString() === userId?.toString()) {
      const updatedCurrent = nextUsers.find((user) => user.id?.toString() === userId?.toString())
      if (updatedCurrent) localStorage.setItem('currentUser', JSON.stringify(updatedCurrent))
    }

    showToast(`User role updated to ${nextRole}`, 'success')
    reload()
  }

  const handleToggleSuspended = (userId) => {
    const nextUsers = users.map((user) => {
      if (user.id?.toString() !== userId?.toString()) return user
      return { ...user, suspended: !user.suspended }
    })

    setRegisteredUsers(nextUsers)

    const updatedUser = nextUsers.find((user) => user.id?.toString() === userId?.toString())
    const authCurrent = getCurrentUser()
    if (authCurrent?.id?.toString() === userId?.toString() && updatedUser) {
      localStorage.setItem('currentUser', JSON.stringify(updatedUser))
    }

    showToast(updatedUser?.suspended ? 'User suspended' : 'User reinstated', 'info')
    reload()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">Admin Moderation</h1>
        <div className="flex gap-2">
          <Badge variant="warning">{pendingMaterials.length} Pending</Badge>
          <Badge variant="danger">{reportedPending.length} Reports</Badge>
        </div>
      </div>

      <div className="border-b border-gray-200 dark:border-gray-700">
        <div className="flex gap-6 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 border-b-2 text-sm font-medium ${
                activeTab === tab.id
                  ? 'border-primary-600 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'pending' && (
        <div className="space-y-4">
          {pendingMaterials.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 space-y-2">
              <CheckCircle className="h-10 w-10 text-emerald-500 mx-auto" />
              <p className="font-medium text-gray-900 dark:text-white">All materials are verified!</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">No pending verifications at this time.</p>
            </div>
          ) : (
            pendingMaterials.map((material) => (
              <div key={material.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{material.title}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Module: {material.module}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Uploaded by: {getUserDisplayName(material.uploadedBy)}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Upload date: {material.uploadDate || '-'}</p>
                  </div>
                  <Badge variant="secondary">{material.contentType || 'Material'}</Badge>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <Button size="sm" variant="success" onClick={() => handleVerify(material)}>Verify</Button>
                  <Button size="sm" variant="primary" onClick={() => handleUnderReview(material)}>Under Review</Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setOpenRejectById((prev) => ({ ...prev, [material.id]: !prev[material.id] }))}
                  >
                    Reject
                  </Button>
                </div>

                {openRejectById[material.id] && (
                  <div className="space-y-2 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Reason for rejection (required)</label>
                    <textarea
                      rows={3}
                      maxLength={300}
                      value={rejectReasonById[material.id] || ''}
                      onChange={(e) => {
                        const value = e.target.value.slice(0, 300)
                        setRejectReasonById((prev) => ({ ...prev, [material.id]: value }))
                        setRejectErrorById((prev) => ({
                          ...prev,
                          [material.id]: value.trim().length >= 10 ? '' : 'Please provide a reason for rejection',
                        }))
                      }}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-red-600 dark:text-red-400">{rejectErrorById[material.id] || ''}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{(rejectReasonById[material.id] || '').length}/300</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="danger" onClick={() => handleReject(material)}>
                        Confirm Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setOpenRejectById((prev) => ({ ...prev, [material.id]: false }))
                          setRejectErrorById((prev) => ({ ...prev, [material.id]: '' }))
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'reported' && (
        <div className="space-y-4">
          {reportedPending.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              No reported content to review.
            </div>
          ) : (
            reportedPending.map((report) => {
              const material = materials.find((item) => item.id?.toString() === report.materialId?.toString())
              return (
                <div key={report.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{report.materialTitle || material?.title || 'Unknown Material'}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Reason: {report.reason || 'Not specified'}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Reported by {typeof report.reportedBy === 'object' ? report.reportedBy?.fullName || report.reportedBy?.name : report.reportedBy || 'Unknown'}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Date reported: {formatDate(report.createdAt)}</p>
                      <div className="mt-2">
                        <StatusBadge status={normalizeStatus(material?.status)} />
                      </div>
                    </div>
                    {material?.isFlagged ? (
                      <Badge variant="danger" className="inline-flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Flagged
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Normal</Badge>
                    )}
                  </div>
                  <div className="flex gap-2 mt-3 flex-wrap">
                    <Button size="sm" onClick={() => handleApproveReport(report)}>Approve</Button>
                    <Button size="sm" variant="secondary" onClick={() => handleHideReport(report)}>Hide</Button>
                    <Button size="sm" variant="danger" onClick={() => handleRemoveReport(report)}>Remove</Button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {activeTab === 'all' && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
            <div className="relative">
              <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={materialSearch}
                onChange={(e) => setMaterialSearch(e.target.value)}
                placeholder="Search by title or module..."
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <select
              value={materialStatusFilter}
              onChange={(e) => setMaterialStatusFilter(e.target.value)}
              className="w-full md:w-72 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
            >
              <option value="All">All Statuses</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-600 dark:text-gray-400">
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Content Type</th>
                  <th className="px-4 py-3">Uploaded By</th>
                  <th className="px-4 py-3">Upload Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Override</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAllMaterials.map((material) => (
                  <tr key={material.id} className="border-b border-gray-100 dark:border-gray-700/60 text-gray-900 dark:text-gray-100">
                    <td className="px-4 py-3 font-medium">{material.title}</td>
                    <td className="px-4 py-3">{material.module}</td>
                    <td className="px-4 py-3">{material.contentType || 'Material'}</td>
                    <td className="px-4 py-3">{getUserDisplayName(material.uploadedBy)}</td>
                    <td className="px-4 py-3">{material.uploadDate || formatDate(material.uploadedAt)}</td>
                    <td className="px-4 py-3"><StatusBadge status={material.status} /></td>
                    <td className="px-4 py-3">
                      <select
                        value={normalizeStatus(material.status)}
                        onChange={(e) => handleStatusChange(material, e.target.value)}
                        className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 py-1.5 text-xs"
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="danger" leftIcon={<Trash2 className="h-3 w-3" />} onClick={() => handleDeleteMaterial(material)}>
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredAllMaterials.length === 0 && (
            <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-8">
              No materials found for the selected filters.
            </div>
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 text-left text-gray-600 dark:text-gray-400">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Trust Score</th>
                <th className="px-4 py-3">Joined Date</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const score = Number(user.trustScore) || 0
                const trust = trustBadgeMeta(score)
                return (
                  <tr key={user.id} className="border-b border-gray-100 dark:border-gray-700/60 text-gray-900 dark:text-gray-100">
                    <td className="px-4 py-3 font-medium">{user.fullName || user.name || '-'}</td>
                    <td className="px-4 py-3">{user.email || '-'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={user.role || 'student'}
                        onChange={(e) => handleUserRoleChange(user.id, e.target.value)}
                        className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 py-1.5 text-xs"
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Badge variant={trust.variant}>{trust.label}</Badge>
                        <span>{score}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">{formatDate(user.createdAt || user.joinedDate)}</td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant={user.suspended ? 'secondary' : 'danger'}
                        onClick={() => handleToggleSuspended(user.id)}
                      >
                        {user.suspended ? 'Reinstate' : 'Suspend'}
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
