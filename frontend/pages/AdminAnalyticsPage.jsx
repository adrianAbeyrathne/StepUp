import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Users,
  FileText,
  GraduationCap,
  TrendingUp,
  Activity,
  Download,
} from 'lucide-react'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from '../components/charts/rechartsShim'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899']

function readArray(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function toDateValue(value) {
  if (!value) return 0
  const direct = new Date(value).getTime()
  if (!Number.isNaN(direct)) return direct
  const match = /^([0-3]?\d)\/([01]?\d)\/(\d{4})$/.exec(value)
  if (!match) return 0
  const dd = Number(match[1])
  const mm = Number(match[2]) - 1
  const yyyy = Number(match[3])
  return new Date(yyyy, mm, dd).getTime()
}

export function AdminAnalyticsPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalMaterials: 0,
    totalClassrooms: 0,
    totalSessions: 0,
    studentCount: 0,
    tutorCount: 0,
    adminCount: 0,
    verifiedMaterials: 0,
    pendingMaterials: 0,
    rejectedMaterials: 0,
  })

  const [materialsByModule, setMaterialsByModule] = useState([])
  const [sessionsByMonth, setSessionsByMonth] = useState([])
  const [recentActivity, setRecentActivity] = useState([])

  useEffect(() => {
    const loadAnalyticsData = () => {
      const users = readArray('registeredUsers')
      const materials = readArray('uploadedMaterials')
      const classrooms = readArray('createdClassrooms')
      const sessions = readArray('classroomSessions')

      const studentCount = users.filter((u) => (u.role || '').toLowerCase() === 'student').length
      const tutorCount = users.filter((u) => (u.role || '').toLowerCase() === 'tutor').length
      const adminCount = users.filter((u) => (u.role || '').toLowerCase() === 'admin').length

      const verifiedMaterials = materials.filter((m) => m.status === 'Verified').length
      const pendingMaterials = materials.filter((m) => m.status === 'Pending Verification').length
      const rejectedMaterials = materials.filter((m) => m.status === 'Rejected').length

      setStats({
        totalUsers: users.length,
        totalMaterials: materials.length,
        totalClassrooms: classrooms.length,
        totalSessions: sessions.length,
        studentCount,
        tutorCount,
        adminCount,
        verifiedMaterials,
        pendingMaterials,
        rejectedMaterials,
      })

      const moduleMap = {}
      materials.forEach((m) => {
        const mod = m.module || 'Unknown'
        moduleMap[mod] = (moduleMap[mod] || 0) + 1
      })
      const moduleData = Object.entries(moduleMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6)
      setMaterialsByModule(moduleData)

      const monthMap = {}
      sessions.forEach((s) => {
        if (!s.date) return
        const date = new Date(s.date)
        if (Number.isNaN(date.getTime())) return
        const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
        monthMap[monthKey] = (monthMap[monthKey] || 0) + 1
      })
      const monthData = Object.entries(monthMap)
        .map(([name, sessionsCount]) => ({ name, sessions: sessionsCount }))
        .slice(-6)
      setSessionsByMonth(monthData)

      const recent = [...materials]
        .sort((a, b) => toDateValue(b.uploadDate || b.createdAt) - toDateValue(a.uploadDate || a.createdAt))
        .slice(0, 10)
        .map((m) => ({
          title: m.title || 'Untitled Material',
          uploadedBy: m.uploadedBy || 'Unknown',
          status: m.status || 'Pending Verification',
          date: m.uploadDate || (m.createdAt ? new Date(m.createdAt).toLocaleDateString('en-GB') : '-'),
        }))
      setRecentActivity(recent)
    }

    loadAnalyticsData()
    const pollId = window.setInterval(loadAnalyticsData, 3000)
    const onStorage = () => loadAnalyticsData()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') loadAnalyticsData()
    }

    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.clearInterval(pollId)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const exportReport = () => {
    const report = `
STEPUP PLATFORM ANALYTICS REPORT
Generated: ${new Date().toLocaleString()}

=================================
PLATFORM STATISTICS
=================================
Total Users: ${stats.totalUsers}
  - Students: ${stats.studentCount}
  - Tutors: ${stats.tutorCount}
  - Admins: ${stats.adminCount}

Total Materials: ${stats.totalMaterials}
  - Verified: ${stats.verifiedMaterials}
  - Pending: ${stats.pendingMaterials}
  - Rejected: ${stats.rejectedMaterials}

Total Classrooms: ${stats.totalClassrooms}
Total Sessions: ${stats.totalSessions}

=================================
MATERIALS BY MODULE
=================================
${materialsByModule.map((m) => `${m.name}: ${m.value}`).join('\n')}

=================================
RECENT ACTIVITY
=================================
${recentActivity.map((a) => `${a.date} - ${a.title} (${a.uploadedBy}) [${a.status}]`).join('\n')}
    `.trim()

    const blob = new Blob([report], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `StepUp-Analytics-${Date.now()}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
            Analytics Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Platform performance and insights
          </p>
        </div>
        <Button leftIcon={<Download className="h-4 w-4" />} onClick={exportReport}>
          Export Report
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Users"
          value={stats.totalUsers}
          icon={<Users className="h-6 w-6" />}
          color="blue"
          subtitle={`${stats.studentCount} Students, ${stats.tutorCount} Tutors`}
        />
        <StatsCard
          title="Total Materials"
          value={stats.totalMaterials}
          icon={<FileText className="h-6 w-6" />}
          color="green"
          subtitle={`${stats.verifiedMaterials} Verified`}
        />
        <StatsCard
          title="Classrooms"
          value={stats.totalClassrooms}
          icon={<GraduationCap className="h-6 w-6" />}
          color="purple"
          subtitle="Active learning spaces"
        />
        <StatsCard
          title="Sessions"
          value={stats.totalSessions}
          icon={<Activity className="h-6 w-6" />}
          color="orange"
          subtitle="Scheduled study sessions"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Materials by Status
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Verified', value: stats.verifiedMaterials },
                  { name: 'Pending', value: stats.pendingMaterials },
                  { name: 'Rejected', value: stats.rejectedMaterials },
                ]}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                <Cell fill="#10B981" />
                <Cell fill="#F59E0B" />
                <Cell fill="#EF4444" />
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Users by Role
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={[
                  { name: 'Students', value: stats.studentCount },
                  { name: 'Tutors', value: stats.tutorCount },
                  { name: 'Admins', value: stats.adminCount },
                ]}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                fill="#8884d8"
                paddingAngle={5}
                dataKey="value"
                label
              >
                <Cell fill="#3B82F6" />
                <Cell fill="#8B5CF6" />
                <Cell fill="#EC4899" />
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {materialsByModule.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Materials by Module
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={materialsByModule}>
              <XAxis dataKey="name" tick={{ fill: '#9CA3AF' }} />
              <YAxis tick={{ fill: '#9CA3AF' }} />
              <Tooltip />
              <Bar dataKey="value" fill="#3B82F6">
                {materialsByModule.map((entry, index) => (
                  <Cell key={`${entry.name}-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {sessionsByMonth.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Sessions Over Time
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={sessionsByMonth}>
              <XAxis dataKey="name" tick={{ fill: '#9CA3AF' }} />
              <YAxis tick={{ fill: '#9CA3AF' }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="sessions" stroke="#10B981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Recent Material Uploads
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Title</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Uploaded By</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">Date</th>
              </tr>
            </thead>
            <tbody>
              {recentActivity.map((activity, idx) => (
                <tr key={idx} className="border-b border-gray-100 dark:border-gray-700/50">
                  <td className="py-3 px-4 text-sm text-gray-900 dark:text-white">{activity.title}</td>
                  <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{activity.uploadedBy}</td>
                  <td className="py-3 px-4">
                    <Badge
                      variant={
                        activity.status === 'Verified'
                          ? 'success'
                          : activity.status === 'Rejected'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {activity.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{activity.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function StatsCard({ title, value, icon, color, subtitle }) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
    orange: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        <TrendingUp className="h-5 w-5 text-gray-400" />
      </div>
      <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
        {title}
      </h3>
      <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
        {value}
      </p>
      {subtitle && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
          {subtitle}
        </p>
      )}
    </motion.div>
  )
}
