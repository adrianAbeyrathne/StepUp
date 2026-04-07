import { useEffect, useMemo, useState } from 'react'
import { Calendar, CheckCircle, Clock, DollarSign, Plus, Upload, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { StatusBadge } from '../components/materials/StatusBadge'
import { showToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import { getUploadedMaterials, getUserDisplayName, normalizeStatus } from '../utils/contentWorkflow'
import { addNotification } from '../utils/notificationHelper'

const MODULE_OPTIONS = [
  'IT1001',
  'IT1002',
  'IT1003',
  'IT1004',
  'IT2001',
  'IT2002',
  'IT2003',
  'IT2004',
  'IT3001',
  'IT3002',
  'IT3003',
  'IT3004',
]

const EMPTY_FORM = {
  title: '',
  description: '',
  module: 'IT1001',
  date: '',
  time: '',
  maxStudents: 10,
  price: 500,
}

function getTutorSessions(tutorId) {
  try {
    const parsed = JSON.parse(localStorage.getItem('tutorSessions') || '[]')
    const list = Array.isArray(parsed) ? parsed : []
    return list.filter((session) => session.tutorId?.toString() === tutorId?.toString())
  } catch {
    return []
  }
}

function getTutorEarnings(tutorId, sessions) {
  try {
    const parsed = JSON.parse(localStorage.getItem('tutorEarnings') || '{}')
    const direct = parsed?.[tutorId]
    if (direct) return direct
  } catch {
    // ignore
  }

  const total = sessions.reduce((sum, session) => sum + Number(session.price || 0), 0)
  const thisMonth = sessions
    .filter((session) => {
      const d = new Date(`${session.date}T${session.time || '00:00'}`)
      const now = new Date()
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    .reduce((sum, session) => sum + Number(session.price || 0), 0)
  const completed = sessions.filter((session) => (session.status || '').toLowerCase() === 'completed').length
  return { totalEarnings: total, thisMonth, sessionsCompleted: completed }
}

function safeParseList(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function getPendingVerificationMaterials() {
  return safeParseList('uploadedMaterials').filter((material) => normalizeStatus(material?.status) === 'Pending Verification')
}

function resolveUploaderId(material) {
  if (material?.uploaderId) return material.uploaderId.toString()

  const uploaderName = getUserDisplayName(material?.uploadedBy).toLowerCase()
  const users = safeParseList('registeredUsers')
  const matched = users.find((user) => getUserDisplayName(user).toLowerCase() === uploaderName)
  return matched?.id?.toString?.() || null
}

export function TutorDashboardPage() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const [showSessionForm, setShowSessionForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [refreshTick, setRefreshTick] = useState(0)
  const [pendingMaterials, setPendingMaterials] = useState([])
  const [openRejectById, setOpenRejectById] = useState({})
  const [rejectReasonById, setRejectReasonById] = useState({})
  const [rejectErrorById, setRejectErrorById] = useState({})

  const sessions = useMemo(() => getTutorSessions(currentUser?.id), [currentUser?.id, refreshTick])
  const sortedSessions = [...sessions].sort((a, b) => {
    const da = new Date(`${a.date}T${a.time || '00:00'}`).getTime()
    const db = new Date(`${b.date}T${b.time || '00:00'}`).getTime()
    return da - db
  })
  const upcomingSessions = sortedSessions.filter((session) => new Date(`${session.date}T${session.time || '00:00'}`) >= new Date())
  const myMaterials = getUploadedMaterials().filter(
    (material) => getUserDisplayName(material?.uploadedBy).toLowerCase() === (currentUser?.fullName || currentUser?.name || '').toLowerCase(),
  )
  const earnings = getTutorEarnings(currentUser?.id, sessions)

  useEffect(() => {
    setPendingMaterials(getPendingVerificationMaterials())
  }, [refreshTick])

  const validateSession = () => {
    const nextErrors = {}
    if ((form.title || '').trim().length < 3) nextErrors.title = 'Title must be at least 3 characters'
    if (!form.date) {
      nextErrors.date = 'Session date must be in the future'
    } else {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const selected = new Date(form.date)
      selected.setHours(0, 0, 0, 0)
      if (selected <= today) nextErrors.date = 'Session date must be in the future'
    }
    if (!form.time) nextErrors.time = 'Time is required'
    const max = Number(form.maxStudents)
    if (!Number.isFinite(max) || max < 1 || max > 50) nextErrors.maxStudents = 'Max students must be between 1 and 50'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const saveSession = () => {
    if (!validateSession()) return
    try {
      const parsed = JSON.parse(localStorage.getItem('tutorSessions') || '[]')
      const list = Array.isArray(parsed) ? parsed : []
      const next = [
        {
          id: `ts_${Date.now()}`,
          tutorId: currentUser?.id,
          tutorName: currentUser?.fullName || currentUser?.name || 'Tutor',
          title: form.title.trim(),
          description: form.description.trim(),
          module: form.module,
          date: form.date,
          time: form.time,
          maxStudents: Number(form.maxStudents),
          enrolledStudents: [],
          price: Number(form.price),
          status: 'scheduled',
          createdAt: new Date().toISOString(),
        },
        ...list,
      ]
      localStorage.setItem('tutorSessions', JSON.stringify(next))
      showToast('Session scheduled successfully!', 'success')
      setForm(EMPTY_FORM)
      setErrors({})
      setShowSessionForm(false)
      setRefreshTick((prev) => prev + 1)
    } catch {
      showToast('Failed to schedule session.', 'error')
    }
  }

  const handleVerifyMaterial = (material) => {
    try {
      const uploaded = safeParseList('uploadedMaterials')
      const next = uploaded.map((item) => {
        if (item?.id?.toString() !== material?.id?.toString()) return item
        return {
          ...item,
          status: 'Verified',
          verifiedBy: currentUser?.fullName || currentUser?.name || 'Tutor',
          verifiedDate: new Date().toLocaleDateString('en-GB'),
          rejectionReason: '',
        }
      })
      localStorage.setItem('uploadedMaterials', JSON.stringify(next))

      const uploaderId = resolveUploaderId(material)
      if (uploaderId) {
        addNotification(
          uploaderId,
          'Material Verified ✓',
          `Your material '${material.title}' has been verified by ${currentUser?.fullName || currentUser?.name || 'Tutor'} and is now available to students.`,
          'verified',
          `/library/${material.id}`,
        )
      }

      showToast('Material verified successfully!', 'success')
      setPendingMaterials((prev) => prev.filter((item) => item.id?.toString() !== material.id?.toString()))
      setRefreshTick((prev) => prev + 1)
    } catch {
      showToast('Failed to verify material.', 'error')
    }
  }

  const handleRejectMaterial = (material) => {
    const reason = (rejectReasonById[material.id] || '').trim()
    if (reason.length < 10 || reason.length > 300) {
      setRejectErrorById((prev) => ({ ...prev, [material.id]: 'Please provide a reason for rejection' }))
      return
    }

    try {
      const uploaded = safeParseList('uploadedMaterials')
      const next = uploaded.map((item) => {
        if (item?.id?.toString() !== material?.id?.toString()) return item
        return {
          ...item,
          status: 'Rejected',
          rejectionReason: reason,
        }
      })
      localStorage.setItem('uploadedMaterials', JSON.stringify(next))

      const uploaderId = resolveUploaderId(material)
      if (uploaderId) {
        addNotification(
          uploaderId,
          'Material Rejected',
          `Your material '${material.title}' was rejected. Reason: ${reason}. Please review and re-upload.`,
          'rejected',
          `/library/${material.id}`,
        )
      }

      showToast('Material rejected.', 'info')
      setPendingMaterials((prev) => prev.filter((item) => item.id?.toString() !== material.id?.toString()))
      setOpenRejectById((prev) => ({ ...prev, [material.id]: false }))
      setRejectErrorById((prev) => ({ ...prev, [material.id]: '' }))
      setRefreshTick((prev) => prev + 1)
    } catch {
      showToast('Failed to reject material.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">Tutor Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Total Earnings" value={`Rs. ${(earnings.totalEarnings || 0).toLocaleString()}`} icon={DollarSign} />
        <StatCard label="This Month" value={`Rs. ${(earnings.thisMonth || 0).toLocaleString()}`} icon={Calendar} />
        <StatCard label="Sessions Completed" value={earnings.sessionsCompleted || 0} icon={Clock} />
      </div>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">My Sessions</h2>
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowSessionForm((prev) => !prev)}>
            Schedule New Session
          </Button>
        </div>

        {showSessionForm && (
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3">
            <input
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
            />
            {errors.title && <p className="text-sm text-red-600 dark:text-red-400">{errors.title}</p>}
            <textarea
              rows={3}
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm resize-none"
            />
            <select
              value={form.module}
              onChange={(e) => setForm((prev) => ({ ...prev, module: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
            >
              {MODULE_OPTIONS.map((module) => (
                <option key={module} value={module}>
                  {module}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
                />
                {errors.date && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.date}</p>}
              </div>
              <div>
                <input
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm((prev) => ({ ...prev, time: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
                />
                {errors.time && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.time}</p>}
              </div>
              <div>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={form.maxStudents}
                  onChange={(e) => setForm((prev) => ({ ...prev, maxStudents: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
                />
                {errors.maxStudents && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.maxStudents}</p>}
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-600 dark:text-gray-400">Price: Rs. {Number(form.price)}</label>
              <input
                type="range"
                min="500"
                max="1000"
                step="50"
                value={form.price}
                onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                className="w-full"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowSessionForm(false)}>Cancel</Button>
              <Button onClick={saveSession}>Save Session</Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {upcomingSessions.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">No upcoming sessions.</p>
          ) : (
            upcomingSessions.slice(0, 5).map((session) => (
              <div key={session.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{session.title}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{session.date} at {session.time}</p>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300">{(session.enrolledStudents || []).length}/{session.maxStudents}</p>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Pending Verification</h2>

        {pendingMaterials.length === 0 ? (
          <div className="py-10 text-center">
            <CheckCircle className="h-10 w-10 text-emerald-500 mx-auto" />
            <p className="mt-3 font-medium text-gray-900 dark:text-white">All materials are verified!</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">No pending verifications at this time.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingMaterials.map((material) => {
              const reasonText = rejectReasonById[material.id] || ''
              return (
                <div key={material.id} className="rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">{material.title}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Module: {material.module}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Uploaded by: {getUserDisplayName(material.uploadedBy)}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Upload date: {material.uploadDate || '-'}</p>
                    </div>
                    <Badge variant="info">{material.contentType || 'Material'}</Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="success" onClick={() => handleVerifyMaterial(material)}>
                      Verify
                    </Button>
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
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Reason for rejection (required)</label>
                      <textarea
                        rows={3}
                        maxLength={300}
                        value={reasonText}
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
                        <p className="text-xs text-gray-500 dark:text-gray-400">{reasonText.length}/300</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="danger" onClick={() => handleRejectMaterial(material)}>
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
              )
            })}
          </div>
        )}
      </section>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">My Uploaded Materials</h2>
        {myMaterials.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">No uploads yet.</p>
        ) : (
          myMaterials.slice(0, 4).map((material) => (
            <div key={material.id} className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 p-3">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{material.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{material.module}</p>
              </div>
              <StatusBadge status={material.status} />
            </div>
          ))
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Button leftIcon={<Calendar className="h-4 w-4" />} onClick={() => setShowSessionForm(true)}>
          Schedule Session
        </Button>
        <Button variant="secondary" leftIcon={<Upload className="h-4 w-4" />} onClick={() => navigate('/upload')}>
          Upload Material
        </Button>
        <Button variant="secondary" leftIcon={<User className="h-4 w-4" />} onClick={() => navigate('/profile')}>
          View My Profile
        </Button>
      </section>
    </div>
  )
}

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
        <Icon className="h-4 w-4" />
        <span className="text-sm">{label}</span>
      </div>
      <p className="text-xl font-bold text-gray-900 dark:text-white mt-2">{value}</p>
    </div>
  )
}
