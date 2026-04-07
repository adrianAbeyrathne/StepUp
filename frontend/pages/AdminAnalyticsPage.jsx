import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Calendar,
  Clock,
  Copy,
  FileWarning,
  Flag,
  Home,
  PieChart as PieChartIcon,
  RefreshCcw,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '../components/ui/Button'
import { showToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import {
  mockClassrooms,
  mockMaterials,
  mockReports,
  mockSessions,
  mockUsers,
} from '../data/mockData'
import { normalizeStatus } from '../utils/contentWorkflow'

function safeReadArray(key, fallback = []) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

function parseDate(value) {
  const raw = String(value || '').trim()
  if (!raw) return null

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(raw)
    return Number.isNaN(d.getTime()) ? null : d
  }

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) {
    const [day, month, year] = raw.split('/').map(Number)
    const d = new Date(year, (month || 1) - 1, day || 1)
    return Number.isNaN(d.getTime()) ? null : d
  }

  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? null : d
}

function getIsoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDateTime(value) {
  return new Date(value).toLocaleString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatTimeAgo(value) {
  const date = parseDate(value)
  if (!date) return 'Unknown time'

  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`

  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d ago`

  return date.toLocaleDateString('en-GB')
}

function normalizeRole(role) {
  const raw = String(role || '').toLowerCase()
  if (raw === 'student') return 'student'
  if (raw === 'tutor') return 'tutor'
  if (raw === 'admin') return 'admin'
  return raw
}

function normalizeContentType(type) {
  const raw = String(type || '').toLowerCase().trim()
  if (raw.includes('past')) return 'Past Papers'
  if (raw.includes('record')) return 'Recordings'
  if (raw.includes('summary')) return 'Summaries'
  return 'Notes'
}

function getUploaderName(material) {
  if (typeof material?.uploadedBy === 'string') return material.uploadedBy
  return (
    material?.uploadedBy?.fullName ||
    material?.uploadedBy?.name ||
    material?.ownerName ||
    'Unknown User'
  )
}

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const duration = 900
    const start = performance.now()
    let raf = 0

    const tick = (time) => {
      const progress = Math.min((time - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(value * eased))
      if (progress < 1) {
        raf = requestAnimationFrame(tick)
      }
    }

    setDisplay(0)
    raf = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(raf)
  }, [value])

  return <span>{display.toLocaleString()}</span>
}

function StatCard({ icon: Icon, iconClass, title, value, subtitle, badge }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            <AnimatedNumber value={value} />
          </p>
        </div>
        <div className={`rounded-lg p-2 ${iconClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">{subtitle}</p>
      {badge ? (
        <span className="mt-3 inline-flex rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 px-2.5 py-1 text-xs font-semibold">
          {badge}
        </span>
      ) : null}
    </div>
  )
}

const STATUS_COLORS = {
  Verified: '#16a34a',
  Pending: '#f59e0b',
  Rejected: '#dc2626',
  Flagged: '#f97316',
}

const USER_COLORS = ['#2563eb', '#7c3aed', '#dc2626']
const TYPE_COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#a855f7']

export function AdminAnalyticsPage() {
  const navigate = useNavigate()
  const { currentUser, isAdmin, isLoading } = useAuth()

  const [refreshTick, setRefreshTick] = useState(0)
  const [lastUpdated, setLastUpdated] = useState(new Date())

  useEffect(() => {
    if (isLoading) return
    if (!isAdmin) {
      showToast('Access denied', 'error')
      navigate('/dashboard', { replace: true })
    }
  }, [isAdmin, isLoading, navigate])

  const users = useMemo(() => {
    const list = safeReadArray('registeredUsers')
    return list.length ? list : mockUsers
  }, [refreshTick])

  const createdClassrooms = useMemo(() => safeReadArray('createdClassrooms'), [refreshTick])
  const uploadedMaterials = useMemo(() => safeReadArray('uploadedMaterials'), [refreshTick])
  const reportedMaterialsRaw = useMemo(() => safeReadArray('reportedMaterials'), [refreshTick])
  const calendarEvents = useMemo(() => safeReadArray('calendarEvents'), [refreshTick])

  const materials = useMemo(() => {
    const merged = [...uploadedMaterials, ...mockMaterials]
    return merged.map((material) => {
      const normalized = normalizeStatus(material?.status)
      return {
        ...material,
        normalizedStatus: normalized,
        contentTypeNormalized: normalizeContentType(material?.contentType),
      }
    })
  }, [uploadedMaterials])

  const reports = useMemo(() => {
    if (reportedMaterialsRaw.length > 0) return reportedMaterialsRaw
    return mockReports
  }, [reportedMaterialsRaw])

  const userBreakdown = useMemo(() => {
    const students = users.filter((u) => normalizeRole(u?.role) === 'student').length
    const tutors = users.filter((u) => normalizeRole(u?.role) === 'tutor').length
    const admins = users.filter((u) => normalizeRole(u?.role) === 'admin').length
    return { students, tutors, admins }
  }, [users])

  const materialBreakdown = useMemo(() => {
    const verified = materials.filter((m) => m.normalizedStatus === 'Verified').length
    const pending = materials.filter((m) => m.normalizedStatus === 'Pending Verification').length
    const rejected = materials.filter((m) => m.normalizedStatus === 'Rejected').length
    const flagged = materials.filter((m) => m.normalizedStatus === 'Flagged' || m.isFlagged).length
    return { verified, pending, rejected, flagged }
  }, [materials])

  const classroomBreakdown = useMemo(() => {
    const combined = [...createdClassrooms, ...mockClassrooms]
    const shared = combined.filter((c) => String(c?.privacy || 'shared').toLowerCase() !== 'private').length
    const privateCount = combined.filter((c) => String(c?.privacy || '').toLowerCase() === 'private').length
    return { shared, privateCount }
  }, [createdClassrooms])

  const sessionCount = useMemo(() => {
    if (!calendarEvents.length) return mockSessions.length
    return calendarEvents.filter((event) => {
      const category = String(event?.category || '').toLowerCase()
      const title = String(event?.title || '').toLowerCase()
      return category.includes('session') || title.includes('session')
    }).length
  }, [calendarEvents])

  const pendingReportsCount = useMemo(
    () => reports.filter((r) => String(r?.status || 'pending').toLowerCase() === 'pending').length,
    [reports],
  )

  const totals = useMemo(() => {
    return {
      users: users.length,
      materials: uploadedMaterials.length + mockMaterials.length,
      classrooms: createdClassrooms.length + mockClassrooms.length,
      sessions: sessionCount,
      pendingVerifications: materialBreakdown.pending,
      reportedContent: pendingReportsCount,
    }
  }, [users, uploadedMaterials, createdClassrooms, sessionCount, materialBreakdown.pending, pendingReportsCount])

  const statusChartData = useMemo(
    () => [
      { name: 'Verified', value: materialBreakdown.verified },
      { name: 'Pending', value: materialBreakdown.pending },
      { name: 'Rejected', value: materialBreakdown.rejected },
      { name: 'Flagged', value: materialBreakdown.flagged },
    ],
    [materialBreakdown],
  )

  const typeChartData = useMemo(() => {
    const groups = ['Notes', 'Past Papers', 'Recordings', 'Summaries']
    return groups.map((label) => ({
      name: label,
      count: materials.filter((m) => m.contentTypeNormalized === label).length,
    }))
  }, [materials])

  const userRoleChartData = useMemo(
    () => [
      { name: 'Students', value: userBreakdown.students },
      { name: 'Tutors', value: userBreakdown.tutors },
      { name: 'Admins', value: userBreakdown.admins },
    ],
    [userBreakdown],
  )

  const classroomActivityData = useMemo(() => {
    const today = new Date()
    const base = []

    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      base.push({
        key: getIsoDate(d),
        dateLabel: d.toLocaleDateString('en-GB', { month: 'short', day: '2-digit' }),
        count: 0,
      })
    }

    const map = new Map(base.map((item) => [item.key, item]))

    createdClassrooms.forEach((classroom) => {
      const parsed = parseDate(classroom?.createdDate || classroom?.createdAt)
      if (!parsed) return
      const key = getIsoDate(parsed)
      if (!map.has(key)) return
      map.get(key).count += 1
    })

    return base
  }, [createdClassrooms])

  const hasClassroomActivity = classroomActivityData.some((item) => item.count > 0)

  const recentActivities = useMemo(() => {
    const uploads = uploadedMaterials.map((material) => ({
      id: `upload_${material.id}`,
      icon: Upload,
      iconClass: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300',
      category: 'Upload',
      at: parseDate(material.uploadDate || material.uploadedAt || material.createdAt),
      description: `${getUploaderName(material)} uploaded '${material.title || 'Untitled'}'`,
    }))

    const classrooms = createdClassrooms.map((classroom) => ({
      id: `classroom_${classroom.id}`,
      icon: Home,
      iconClass: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-300',
      category: 'Classroom',
      at: parseDate(classroom.createdDate || classroom.createdAt),
      description: `${classroom.ownerName || classroom.owner || 'Unknown User'} created classroom '${classroom.name || 'Untitled'}'`,
    }))

    const verifications = materials
      .filter((material) => material.verifiedDate || material.verifiedAt)
      .map((material) => ({
        id: `verify_${material.id}`,
        icon: UserCheck,
        iconClass: 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-300',
        category: 'Verification',
        at: parseDate(material.verifiedDate || material.verifiedAt),
        description: `${material.verifiedBy || 'Admin'} verified '${material.title || 'Untitled'}'`,
      }))

    const reportEntries = reports.map((report) => ({
      id: `report_${report.id}`,
      icon: FileWarning,
      iconClass: 'text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-300',
      category: 'Report',
      at: parseDate(report.createdAt || report.reportedAt),
      description: `${typeof report.reportedBy === 'object' ? report.reportedBy?.fullName || report.reportedBy?.name : report.reportedBy || 'Unknown User'} reported '${report.materialTitle || 'Untitled'}'`,
    }))

    return [...uploads, ...classrooms, ...verifications, ...reportEntries]
      .filter((entry) => entry.at)
      .sort((a, b) => b.at.getTime() - a.at.getTime())
  }, [uploadedMaterials, createdClassrooms, materials, reports])

  const summaryText = useMemo(() => {
    return [
      'StepUp Platform Analytics Summary',
      `Generated: ${formatDateTime(new Date())}`,
      `Total Users: ${totals.users} (Students: ${userBreakdown.students}, Tutors: ${userBreakdown.tutors}, Admins: ${userBreakdown.admins})`,
      `Total Materials: ${totals.materials} (Verified: ${materialBreakdown.verified}, Pending: ${materialBreakdown.pending}, Rejected: ${materialBreakdown.rejected}, Flagged: ${materialBreakdown.flagged})`,
      `Total Classrooms: ${totals.classrooms} (Shared: ${classroomBreakdown.shared}, Private: ${classroomBreakdown.privateCount})`,
      `Total Sessions: ${totals.sessions}`,
      `Pending Verifications: ${totals.pendingVerifications}`,
      `Reported Content: ${totals.reportedContent}`,
    ].join('\n')
  }, [totals, userBreakdown, materialBreakdown, classroomBreakdown])

  const handleRefresh = () => {
    setRefreshTick((prev) => prev + 1)
    setLastUpdated(new Date())
    showToast('Analytics refreshed', 'success')
  }

  const handleSegmentClick = (entry) => {
    const statusMap = {
      Verified: 'Verified',
      Pending: 'Pending Verification',
      Rejected: 'Rejected',
      Flagged: 'Flagged',
    }

    const statusFilter = statusMap[entry?.name]
    if (!statusFilter) return

    navigate('/admin/moderation', {
      state: {
        activeTab: 'all',
        materialStatusFilter: statusFilter,
      },
    })
  }

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText)
      showToast('Analytics summary copied to clipboard!', 'success')
    } catch {
      showToast('Failed to copy summary.', 'error')
    }
  }

  const generatePDF = () => {
    const printContent = document.getElementById('analytics-report')
    if (!printContent) {
      showToast('Report content is unavailable.', 'error')
      return
    }

    const originalBody = document.body.innerHTML
    document.body.innerHTML = printContent.innerHTML
    window.print()
    document.body.innerHTML = originalBody
    window.location.reload()
  }

  const chartLabel = ({ name, percent }) => {
    if (!percent || percent <= 0) return ''
    return `${name}: ${(percent * 100).toFixed(0)}%`
  }

  return (
    <>
      <style>{`
        @media print {
          .print-report {
            display: block !important;
            font-family: Arial, sans-serif;
            color: #111827;
            padding: 20px;
            line-height: 1.45;
          }

          .print-report h1,
          .print-report h2 {
            margin: 0 0 10px 0;
          }

          .print-report table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
            margin-bottom: 18px;
            font-size: 12px;
          }

          .print-report th,
          .print-report td {
            border: 1px solid #d1d5db;
            padding: 6px;
            text-align: left;
            vertical-align: top;
          }

          .print-report .report-block {
            margin-bottom: 20px;
            break-inside: avoid;
          }
        }
      `}</style>

      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">Platform Analytics</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Live overview of StepUp activity</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              onClick={generatePDF}
              className="shadow-sm"
              leftIcon={<PieChartIcon className="h-4 w-4" />}
            >
              Generate PDF Report
            </Button>
            <Button variant="secondary" onClick={handleCopySummary} leftIcon={<Copy className="h-4 w-4" />}>
              Copy Summary
            </Button>
            <Button variant="secondary" onClick={handleRefresh} leftIcon={<RefreshCcw className="h-4 w-4" />}>
              Auto-refresh
            </Button>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Last updated: {formatDateTime(lastUpdated)}
            </span>
          </div>
        </div>

        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <StatCard
            icon={Users}
            iconClass="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
            title="Total Users"
            value={totals.users}
            subtitle={`${userBreakdown.students} Students, ${userBreakdown.tutors} Tutors, ${userBreakdown.admins} Admins`}
          />
          <StatCard
            icon={BookOpen}
            iconClass="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
            title="Total Materials"
            value={totals.materials}
            subtitle={`${materialBreakdown.verified} Verified, ${materialBreakdown.pending} Pending, ${materialBreakdown.rejected} Rejected`}
          />
          <StatCard
            icon={Home}
            iconClass="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300"
            title="Total Classrooms"
            value={totals.classrooms}
            subtitle={`${classroomBreakdown.shared} Shared, ${classroomBreakdown.privateCount} Private`}
          />
          <StatCard
            icon={Calendar}
            iconClass="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
            title="Total Sessions"
            value={totals.sessions}
            subtitle="Calendar events with session category"
          />
          <StatCard
            icon={Clock}
            iconClass="bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300"
            title="Pending Verifications"
            value={totals.pendingVerifications}
            subtitle="Materials awaiting admin review"
            badge={totals.pendingVerifications > 0 ? 'Needs Attention' : ''}
          />
          <StatCard
            icon={Flag}
            iconClass="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
            title="Reported Content"
            value={totals.reportedContent}
            subtitle="Pending reports from students and tutors"
            badge={totals.reportedContent > 0 ? 'Needs Attention' : ''}
          />
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Materials by Status</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={96}
                    label={chartLabel}
                    onClick={handleSegmentClick}
                    isAnimationActive
                  >
                    {statusChartData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Materials by Content Type</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeChartData}>
                  <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <Tooltip formatter={(v) => [`${v}`, 'Count']} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} isAnimationActive>
                    {typeChartData.map((entry, index) => (
                      <Cell key={entry.name} fill={TYPE_COLORS[index % TYPE_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Users by Role</h2>
            <div className="relative h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={userRoleChartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={65}
                    outerRadius={100}
                    isAnimationActive
                  >
                    {userRoleChartData.map((entry, index) => (
                      <Cell key={entry.name} fill={USER_COLORS[index % USER_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Users</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">{totals.users}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Classroom Activity</h2>
            <div className="h-72">
              {!hasClassroomActivity ? (
                <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                  No activity yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classroomActivityData}>
                    <XAxis dataKey="dateLabel" tick={{ fill: '#6b7280', fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                    <Tooltip formatter={(v) => [`${v}`, 'Classrooms']} />
                    <Bar dataKey="count" fill="#7c3aed" radius={[8, 8, 0, 0]} isAnimationActive />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Recent Activity Feed</h2>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No recent activity found.</p>
          ) : (
            <div className="space-y-2">
              {recentActivities.slice(0, 10).map((activity) => {
                const Icon = activity.icon
                return (
                  <div
                    key={activity.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-700 p-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className={`mt-0.5 rounded-md p-2 ${activity.iconClass}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{activity.description}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{formatTimeAgo(activity.at)}</p>
                      </div>
                    </div>
                    <span className="inline-flex rounded-full bg-gray-100 dark:bg-gray-700 px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-300">
                      {activity.category}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <div id="analytics-report" className="hidden print-report">
        <h1>StepUp Platform Analytics Report</h1>
        <p>Generated on: {formatDateTime(new Date())}</p>
        <p>Generated by: {currentUser?.fullName || currentUser?.name || currentUser?.email || 'Admin'}</p>

        <div className="report-block">
          <h2>Section 1 - Platform Summary</h2>
          <ul>
            <li>Total users: {totals.users} (Students: {userBreakdown.students}, Tutors: {userBreakdown.tutors}, Admins: {userBreakdown.admins})</li>
            <li>Total materials: {totals.materials} (Verified: {materialBreakdown.verified}, Pending: {materialBreakdown.pending}, Rejected: {materialBreakdown.rejected})</li>
            <li>Total classrooms: {totals.classrooms} (Shared: {classroomBreakdown.shared}, Private: {classroomBreakdown.privateCount})</li>
            <li>Total sessions: {totals.sessions}</li>
            <li>Pending verifications: {totals.pendingVerifications}</li>
            <li>Reported content: {totals.reportedContent}</li>
          </ul>
        </div>

        <div className="report-block">
          <h2>Section 2 - Materials Analysis</h2>
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Module</th>
                <th>Status</th>
                <th>Uploaded By</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {materials.map((material) => (
                <tr key={`pdf_m_${material.id}`}>
                  <td>{material.title || '-'}</td>
                  <td>{material.module || '-'}</td>
                  <td>{material.normalizedStatus}</td>
                  <td>{getUploaderName(material)}</td>
                  <td>{formatDateTime(parseDate(material.uploadDate || material.uploadedAt || material.createdAt) || new Date())}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="report-block">
          <h2>Section 3 - User List</h2>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Trust Score</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={`pdf_u_${user.id}`}>
                  <td>{user.fullName || user.name || '-'}</td>
                  <td>{user.email || '-'}</td>
                  <td>{user.role || '-'}</td>
                  <td>{typeof user.trustScore === 'number' ? user.trustScore : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="report-block">
          <h2>Section 4 - Recent Activity</h2>
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Description</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {recentActivities.slice(0, 20).map((activity) => (
                <tr key={`pdf_a_${activity.id}`}>
                  <td>{activity.category}</td>
                  <td>{activity.description}</td>
                  <td>{formatDateTime(activity.at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
