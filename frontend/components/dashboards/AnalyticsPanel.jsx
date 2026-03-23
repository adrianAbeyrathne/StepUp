import { motion } from 'framer-motion'
import {
  BarChart,
  LineChart,
  PieChart,
  TrendingUp,
  Users,
  FileText,
  Calendar,
  Eye,
} from 'lucide-react'
import { mockUsers, mockMaterials, mockSessions, mockClassrooms } from '../../data/mockData'

// Simple chart components (in a real app, use Chart.js or Recharts)
function SimpleBarChart({ data, title }) {
  const maxValue = Math.max(...data.map((d) => d.value))

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
        {title}
      </h3>
      <div className="space-y-4">
        {data.map((item) => (
          <div key={item.label}>
            <div className="flex justify-between mb-1">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {item.label}
              </span>
              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                {item.value}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-primary-600 h-2 rounded-full"
                style={{
                  width: `${(item.value / maxValue) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, trend, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
          {trend}
        </span>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">
        {value}
      </p>
      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{label}</p>
    </motion.div>
  )
}

export function AnalyticsPanel() {
  // Calculate statistics
  const totalUsers = mockUsers.length
  const activeUsers = mockUsers.filter((u) => u.status === 'active').length
  const studentCount = mockUsers.filter((u) => u.role === 'student').length
  const tutorCount = mockUsers.filter((u) => u.role === 'tutor').length
  const totalMaterials = mockMaterials.length
  const verifiedMaterials = mockMaterials.filter(
    (m) => m.status === 'verified',
  ).length
  const totalSessions = mockSessions.length
  const totalClassrooms = mockClassrooms.length

  // Material status distribution
  const materialStatusData = [
    {
      label: 'Verified',
      value: mockMaterials.filter((m) => m.status === 'verified').length,
    },
    {
      label: 'Pending',
      value: mockMaterials.filter((m) => m.status === 'pending').length,
    },
    {
      label: 'Under Review',
      value: mockMaterials.filter((m) => m.status === 'under-review').length,
    },
    {
      label: 'Rejected',
      value: mockMaterials.filter((m) => m.status === 'rejected').length,
    },
  ]

  // Content type distribution
  const contentTypeData = [
    {
      label: 'Notes',
      value: mockMaterials.filter((m) => m.contentType === 'Note').length,
    },
    {
      label: 'Past Papers',
      value: mockMaterials.filter((m) => m.contentType === 'Past Paper').length,
    },
    {
      label: 'Summaries',
      value: mockMaterials.filter((m) => m.contentType === 'Summary').length,
    },
    {
      label: 'Recordings',
      value: mockMaterials.filter((m) => m.contentType === 'Recording').length,
    },
  ]

  // User growth trend (mock data)
  const userGrowthData = [
    { label: 'Jan', value: 45 },
    { label: 'Feb', value: 52 },
    { label: 'Mar', value: 68 },
    { label: 'Apr', value: 75 },
    { label: 'May', value: 82 },
    { label: 'Jun', value: totalUsers },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
          Platform Analytics 📊
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Monitor platform growth and user engagement metrics.
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="Total Users"
          value={totalUsers}
          trend="+12% this month"
          color="bg-blue-600"
        />
        <StatCard
          icon={FileText}
          label="Materials"
          value={totalMaterials}
          trend="+24 this month"
          color="bg-purple-600"
        />
        <StatCard
          icon={Calendar}
          label="Sessions"
          value={totalSessions}
          trend="+8 this month"
          color="bg-amber-600"
        />
        <StatCard
          icon={Eye}
          label="Material Views"
          value={parseInt(Math.random() * 10000)}
          trend="+34% this month"
          color="bg-emerald-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Material Status Distribution */}
        <SimpleBarChart
          data={materialStatusData}
          title="Material Verification Status"
        />

        {/* Content Type Distribution */}
        <SimpleBarChart
          data={contentTypeData}
          title="Content Type Distribution"
        />
      </div>

      {/* User Engagement Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <SimpleBarChart
          data={userGrowthData}
          title="User Growth Trend"
        />

        {/* User Role Distribution */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
            User Role Distribution
          </h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Students
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {studentCount} ({Math.round((studentCount / totalUsers) * 100)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{
                    width: `${(studentCount / totalUsers) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Tutors
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {tutorCount} ({Math.round((tutorCount / totalUsers) * 100)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-emerald-600 h-2 rounded-full"
                  style={{
                    width: `${(tutorCount / totalUsers) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Active Users
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {activeUsers} ({Math.round((activeUsers / totalUsers) * 100)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-amber-600 h-2 rounded-full"
                  style={{
                    width: `${(activeUsers / totalUsers) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Platform Summary */}
        <div className="bg-gradient-to-br from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 p-6 rounded-lg border border-primary-200 dark:border-primary-800">
          <h3 className="font-semibold text-primary-900 dark:text-primary-100 mb-4">
            Platform Summary
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-primary-800 dark:text-primary-200">
                Total Classrooms
              </span>
              <span className="font-bold text-primary-900 dark:text-primary-100">
                {totalClassrooms}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-primary-800 dark:text-primary-200">
                Verified Materials
              </span>
              <span className="font-bold text-primary-900 dark:text-primary-100">
                {verifiedMaterials}/{totalMaterials}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-primary-800 dark:text-primary-200">
                Verification Rate
              </span>
              <span className="font-bold text-primary-900 dark:text-primary-100">
                {Math.round((verifiedMaterials / totalMaterials) * 100)}%
              </span>
            </div>
            <div className="border-t border-primary-300 dark:border-primary-700 pt-3 flex justify-between">
              <span className="text-primary-800 dark:text-primary-200">
                Platform Health
              </span>
              <span className="font-bold text-primary-900 dark:text-primary-100">
                95%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
