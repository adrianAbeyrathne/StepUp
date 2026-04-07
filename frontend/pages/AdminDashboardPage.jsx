import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle, FileText, Shield, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { StatusBadge } from '../components/materials/StatusBadge'
import { mockClassrooms } from '../data/mockData'
import { showToast } from '../components/ui/Toast'
import { addNotification } from '../utils/notificationHelper'
import {
  getCombinedMaterials,
  getRegisteredUsers,
  getUserDisplayName,
  getReports,
  markMaterialRemoved,
  normalizeStatus,
  resolveReport,
  setMaterialHidden,
  setMaterialStatus,
} from '../utils/contentWorkflow'

function readPlatformActivity() {
  try {
    const parsed = JSON.parse(localStorage.getItem('platformActivityLog') || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readCalendarEvents() {
  try {
    const parsed = JSON.parse(localStorage.getItem('calendarEvents') || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function parseEventDate(dateValue) {
  const raw = String(dateValue || '').trim()
  if (!raw) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const date = new Date(raw)
    return Number.isNaN(date.getTime()) ? null : date
  }
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) {
    const [day, month, year] = raw.split('/').map(Number)
    const date = new Date(year, (month || 1) - 1, day || 1)
    return Number.isNaN(date.getTime()) ? null : date
  }
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? null : date
}

function normalizeFeedCategory(value) {
  const raw = String(value || '').toLowerCase().trim()
  if (raw.includes('tutor')) return 'Tutor Sessions'
  if (raw.includes('classroom')) return 'Classroom Sessions'
  if (raw.includes('reminder')) return 'Reminders'
  return 'Other'
}

function getParticipantCount(event) {
  if (Array.isArray(event?.participants)) return event.participants.length
  if (Array.isArray(event?.enrolledStudents)) return event.enrolledStudents.length
  if (typeof event?.participantCount === 'number') return event.participantCount
  return 0
}

function resolveCreatorMeta(event, users) {
  const userId = event?.userId?.toString?.()
  const direct = users.find((item) => item?.id?.toString?.() === userId)
  if (direct) {
    return {
      name: direct.fullName || direct.name || event?.createdBy || 'Unknown User',
      role: (direct.role || 'user').toLowerCase(),
    }
  }

  const byName = users.find((item) => {
    const userName = (item?.fullName || item?.name || '').toLowerCase()
    return userName && userName === String(event?.createdBy || '').toLowerCase()
  })

  return {
    name: event?.createdBy || byName?.fullName || byName?.name || 'Unknown User',
    role: (byName?.role || 'user').toLowerCase(),
  }
}

export function AdminDashboardPage() {
  const navigate = useNavigate()
  const [refreshTick, setRefreshTick] = useState(0)
  const [feedCategory, setFeedCategory] = useState('All')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const users = getRegisteredUsers()
  const materials = getCombinedMaterials({ includeHidden: true, includeRemoved: true }).map((m) => ({
    ...m,
    status: normalizeStatus(m.status),
  }))
  const reports = getReports()
  const createdClassrooms = (() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('createdClassrooms') || '[]')
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })()

  const pendingVerifications = materials.filter((m) => m.status === 'Pending Verification')
  const pendingReports = reports.filter((r) => (r.status || 'pending') === 'pending')
  const calendarFeed = useMemo(() => {
    const all = readCalendarEvents()
      .filter((item) => item && typeof item === 'object' && item.id && item.title)
      .map((event) => {
        const category = normalizeFeedCategory(event.category)
        const dateObject = parseEventDate(event.date)
        const createdAt = new Date(event.createdAt || Date.now())
        const creator = resolveCreatorMeta(event, users)
        return {
          ...event,
          categoryLabel: category,
          dateObject,
          createdAtObject: createdAt,
          participantsCount: getParticipantCount(event),
          creator,
        }
      })
      .filter((event) => event.dateObject)

    const from = fromDate ? new Date(fromDate) : null
    const to = toDate ? new Date(toDate) : null
    if (to) to.setHours(23, 59, 59, 999)

    return all
      .filter((event) => {
        if (feedCategory !== 'All' && event.categoryLabel !== feedCategory) return false
        if (from && event.dateObject < from) return false
        if (to && event.dateObject > to) return false
        return true
      })
      .sort((a, b) => b.createdAtObject.getTime() - a.createdAtObject.getTime())
  }, [users, refreshTick, feedCategory, fromDate, toDate])

  const recentActivity = useMemo(() => {
    const log = readPlatformActivity()
    if (log.length > 0) return log.slice(0, 5)
    const fallback = [
      ...materials.slice(0, 3).map((m) => ({ id: `mat_${m.id}`, message: `Material uploaded: ${m.title}`, at: m.createdAt || m.uploadDate || new Date().toISOString() })),
      ...users.slice(0, 2).map((u) => ({ id: `usr_${u.id}`, message: `User registered: ${u.fullName || u.name}`, at: u.createdAt || new Date().toISOString() })),
    ]
    return fallback.slice(0, 5)
  }, [refreshTick])

  const doVerify = (materialId) => {
    const material = materials.find((item) => item.id?.toString() === materialId?.toString())
    setMaterialStatus(materialId, 'Verified')
    if (material) {
      const users = getRegisteredUsers()
      const directId = material.uploaderId || material.uploadedById
      const uploader = getUserDisplayName(material.uploadedBy)
      const target = users.find((user) => {
        if (directId && user.id?.toString() === directId?.toString()) return true
        return getUserDisplayName(user).toLowerCase() === uploader.toLowerCase()
      })
      if (target?.id) {
        addNotification(
          target.id,
          'Material Verified ✓',
          `Your material '${material.title}' has been verified and is now trusted by students.`,
          'verified',
          `/library/${material.id}`,
        )
      }
    }
    showToast('Material verified successfully!', 'success')
    setRefreshTick((prev) => prev + 1)
  }

  const doReject = (materialId) => {
    const material = materials.find((item) => item.id?.toString() === materialId?.toString())
    setMaterialStatus(materialId, 'Rejected')
    if (material) {
      const users = getRegisteredUsers()
      const directId = material.uploaderId || material.uploadedById
      const uploader = getUserDisplayName(material.uploadedBy)
      const target = users.find((user) => {
        if (directId && user.id?.toString() === directId?.toString()) return true
        return getUserDisplayName(user).toLowerCase() === uploader.toLowerCase()
      })
      if (target?.id) {
        addNotification(
          target.id,
          'Material Rejected',
          `Your material '${material.title}' was rejected. Please review and re-upload.`,
          'rejected',
          `/library/${material.id}`,
        )
      }
    }
    showToast('Material rejected.', 'info')
    setRefreshTick((prev) => prev + 1)
  }

  const approveReport = (report) => {
    resolveReport(report.id, 'approved_keep')
    showToast('Content approved and kept.', 'success')
    setRefreshTick((prev) => prev + 1)
  }

  const hideReport = (report) => {
    setMaterialHidden(report.materialId, true)
    resolveReport(report.id, 'hidden')
    showToast('Content hidden from library.', 'info')
    setRefreshTick((prev) => prev + 1)
  }

  const removeReport = (report) => {
    markMaterialRemoved(report.materialId)
    resolveReport(report.id, 'removed')
    showToast('Content removed.', 'success')
    setRefreshTick((prev) => prev + 1)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">Admin Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        <Stat label="Total Users" value={users.length} icon={Users} />
        <Stat label="Total Materials" value={materials.length} icon={FileText} />
        <Stat label="Total Classrooms" value={createdClassrooms.length + mockClassrooms.length} icon={Users} />
        <Stat label="Pending Verifications" value={pendingVerifications.length} icon={Shield} />
        <Stat label="Reported Content" value={pendingReports.length} icon={AlertTriangle} />
      </div>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Pending Verifications</h2>
          <button onClick={() => navigate('/admin/moderation')} className="text-sm text-primary-600 hover:underline">View All</button>
        </div>
        {pendingVerifications.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">No pending verifications.</p>
        ) : (
          pendingVerifications.slice(0, 3).map((material) => (
            <div key={material.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 flex items-center justify-between gap-2">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{material.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{material.module}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="success" onClick={() => doVerify(material.id)}>Verify</Button>
                <Button size="sm" variant="danger" onClick={() => doReject(material.id)}>Reject</Button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Reported Content</h2>
          <button onClick={() => navigate('/admin/moderation')} className="text-sm text-primary-600 hover:underline">View All</button>
        </div>
        {pendingReports.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">No pending reports.</p>
        ) : (
          pendingReports.slice(0, 3).map((report) => (
            <div key={report.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{report.materialTitle}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{report.reason}</p>
                </div>
                <StatusBadge status="Flagged" />
              </div>
              <div className="flex gap-2 mt-3">
                <Button size="sm" onClick={() => approveReport(report)}>Approve</Button>
                <Button size="sm" variant="secondary" onClick={() => hideReport(report)}>Hide</Button>
                <Button size="sm" variant="danger" onClick={() => removeReport(report)}>Remove</Button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Activity</h2>
        {recentActivity.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">No activity logged yet.</p>
        ) : (
          recentActivity.slice(0, 5).map((activity) => (
            <div key={activity.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
              <p className="text-sm text-gray-900 dark:text-white">{activity.message}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{new Date(activity.at).toLocaleString()}</p>
            </div>
          ))
        )}
      </section>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Platform Activity Feed</h2>
          <span className="text-sm text-gray-500 dark:text-gray-400">View only</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <select
            value={feedCategory}
            onChange={(e) => setFeedCategory(e.target.value)}
            className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          >
            <option value="All">All</option>
            <option value="Tutor Sessions">Tutor Sessions</option>
            <option value="Classroom Sessions">Classroom Sessions</option>
            <option value="Reminders">Reminders</option>
          </select>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
          />
        </div>

        <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
          {calendarFeed.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">No calendar activity for selected filters.</p>
          ) : (
            calendarFeed.map((event) => (
              <div key={event.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-gray-900 dark:text-white">{event.title}</p>
                  <span className="text-xs px-2 py-1 rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
                    {event.categoryLabel}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                    {event.creator.name}
                  </span>
                  <span className="px-2 py-1 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 uppercase">
                    {event.creator.role}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {event.dateObject.toLocaleDateString('en-GB')} {event.startTime ? `at ${event.startTime}` : ''}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Participants: {event.participantsCount}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Button onClick={() => navigate('/admin/moderation')}>Go to Moderation Panel</Button>
        <Button variant="secondary" onClick={() => navigate('/admin/moderation')}>View All Users</Button>
        <Button variant="secondary" onClick={() => navigate('/library')}>View All Materials</Button>
      </section>
    </div>
  )
}

function Stat({ label, value, icon: Icon }) {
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
