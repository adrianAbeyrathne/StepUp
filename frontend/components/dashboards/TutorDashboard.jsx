import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Calendar, CheckCircle, Clock, Upload, XCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'
import { showToast } from '../ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { mockSessions } from '../../data/mockData'
import { addNotification } from '../../utils/notificationHelper'
import {
  getCombinedMaterials,
  getRegisteredUsers,
  getUserDisplayName,
  normalizeStatus,
  setMaterialStatus,
} from '../../utils/contentWorkflow'

export function TutorDashboard() {
  const navigate = useNavigate()
  const { currentUser, isTutor, isAdmin } = useAuth()
  const [refreshTick, setRefreshTick] = useState(0)
  const [openRejectById, setOpenRejectById] = useState({})
  const [rejectReasonById, setRejectReasonById] = useState({})

  const canVerify = isTutor || isAdmin

  const myScheduledSessions = mockSessions.filter((session) => session.tutorId === currentUser.id)
  const pendingMaterials = useMemo(
    () =>
      getCombinedMaterials({ includeHidden: true }).filter(
        (item) => normalizeStatus(item.status) === 'Pending Verification',
      ),
    [refreshTick],
  )

  const notifyUploader = (material, payload) => {
    const users = getRegisteredUsers()
    const directId = material?.uploaderId || material?.uploadedById
    const uploader = getUserDisplayName(material?.uploadedBy)
    const matched = users.find((item) => {
      if (directId && item.id?.toString() === directId?.toString()) return true
      return getUserDisplayName(item).toLowerCase() === uploader.toLowerCase()
    })
    if (!matched?.id) return
    addNotification(matched.id, payload.title, payload.message, payload.type, `/library/${material?.id}`)
  }

  const handleVerify = (material) => {
    if (!canVerify) {
      showToast('You do not have permission to verify materials', 'error')
      return
    }

    setMaterialStatus(material.id, 'Verified', {
      verifiedBy: currentUser?.fullName || currentUser?.name || 'Tutor',
      verifiedDate: new Date().toLocaleDateString('en-GB'),
      rejectionReason: '',
    })
    notifyUploader(material, {
      title: 'Material Verified ✓',
      message: `Your material '${material.title}' has been verified and is now trusted by students.`,
      type: 'verified',
    })
    showToast('Material verified successfully!', 'success')
    setRefreshTick((prev) => prev + 1)
  }

  const handleReject = (material) => {
    if (!canVerify) {
      showToast('You do not have permission to verify materials', 'error')
      return
    }

    const reason = (rejectReasonById[material.id] || '').trim()
    if (!reason || reason.length < 10) {
      showToast('Please provide a reason for rejection', 'error')
      return
    }

    setMaterialStatus(material.id, 'Rejected', {
      rejectedBy: currentUser?.fullName || currentUser?.name || 'Tutor',
      rejectedDate: new Date().toLocaleDateString('en-GB'),
      rejectionReason: reason,
    })
    notifyUploader(material, {
      title: 'Material Rejected',
      message: `Your material '${material.title}' was rejected. Please review and re-upload.`,
      type: 'rejected',
    })
    showToast('Material rejected.', 'info')
    setOpenRejectById((prev) => ({ ...prev, [material.id]: false }))
    setRefreshTick((prev) => prev + 1)
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
            Welcome back, {(currentUser.fullName || currentUser.name || 'Tutor').split(' ')[0]}!
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Manage sessions and verify pending student materials.</p>
        </div>
        <div className="flex gap-3">
          <Button leftIcon={<Calendar className="h-4 w-4" />} onClick={() => navigate('/sessions')}>
            Schedule Session
          </Button>
          <Button variant="secondary" leftIcon={<Upload className="h-4 w-4" />} onClick={() => navigate('/upload')}>
            Upload Material
          </Button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Verify Materials</h2>
        {pendingMaterials.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">No materials pending verification at this time.</p>
        ) : (
          <div className="space-y-4">
            {pendingMaterials.map((material, index) => (
              <motion.div
                key={material.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="rounded-lg border border-gray-200 dark:border-gray-700 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{material.title}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {material.contentType} • {material.module} • {material.uploadDate || '-'} •{' '}
                      {material.uploadedBy?.name || material.uploadedBy || 'Unknown'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="success" onClick={() => handleVerify(material)}>
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Verify
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setOpenRejectById((prev) => ({ ...prev, [material.id]: !prev[material.id] }))}
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Reject
                    </Button>
                  </div>
                </div>

                {openRejectById[material.id] && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={3}
                      value={rejectReasonById[material.id] || ''}
                      onChange={(e) => setRejectReasonById((prev) => ({ ...prev, [material.id]: e.target.value }))}
                      placeholder="Please provide a reason for rejection (minimum 10 characters)"
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm resize-none"
                    />
                    <Button size="sm" variant="danger" onClick={() => handleReject(material)}>
                      Confirm Rejection
                    </Button>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Upcoming Sessions</h2>
        {myScheduledSessions.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">No scheduled sessions yet.</p>
        ) : (
          <div className="space-y-2">
            {myScheduledSessions.slice(0, 4).map((session) => (
              <div key={session.id} className="flex items-center justify-between rounded-lg bg-gray-50 dark:bg-gray-900 px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{session.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{session.date} at {session.time}</p>
                </div>
                <span className="text-xs text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {session.duration} min
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
