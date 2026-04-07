import { motion } from 'framer-motion'
import {
  Award,
  UserCheck,
  AlertTriangle,
  FileText,
  TrendingUp,
  Users,
  BookOpen,
  Calendar,
  ShieldAlert,
  Clock,
  CheckCircle,
} from 'lucide-react'
import { Button } from '../ui/Button'
import { useNavigate } from 'react-router-dom'
import { mockUsers, mockMaterials, mockReports, mockSessions, mockClassrooms } from '../../data/mockData'

function getUploaderName(uploadedBy) {
  if (!uploadedBy) return 'Unknown User'
  if (typeof uploadedBy === 'string') return uploadedBy
  return uploadedBy.fullName || uploadedBy.name || uploadedBy.email || 'Unknown User'
}

export function AdminDashboard() {
  const navigate = useNavigate()

  // Calculate platform stats
  const totalStudents = mockUsers.filter((u) => u.role === 'student').length
  const totalTutors = mockUsers.filter((u) => u.role === 'tutor').length
  const totalMaterials = mockMaterials.length
  const totalSessions = mockSessions.length

  // Count pending verifications
  const pendingVerifications = mockMaterials.filter((m) => m.status === 'pending').length
  const underReview = mockMaterials.filter((m) => m.status === 'under-review').length

  // Get reported content
  const reportedContent = mockReports.filter((r) => r.status === 'pending')

  // Mock pending tutor registrations (would come from backend)
  const pendingTutorApprovals = 3 // Mock value

  // Recent activity log (mock)
  const recentActivity = [
    { id: 1, type: 'material_upload', user: 'Sarah Silva', action: 'uploaded a new material', time: '2 hours ago' },
    { id: 2, type: 'session_created', user: 'Prof. Jayasinghe', action: 'created a new session', time: '4 hours ago' },
    { id: 3, type: 'user_join', user: 'Alex Perera', action: 'joined a classroom', time: '6 hours ago' },
    { id: 4, type: 'content_flagged', user: 'System', action: 'flagged inappropriate content', time: '8 hours ago' },
    { id: 5, type: 'material_verified', user: 'Admin', action: 'verified a material', time: '10 hours ago' },
  ]

  const stats = [
    {
      label: 'Total Students',
      value: totalStudents,
      icon: Users,
      color: 'bg-blue-500',
      trend: '+12% this month',
    },
    {
      label: 'Total Tutors',
      value: totalTutors,
      icon: Award,
      color: 'bg-emerald-500',
      trend: '+5% this month',
    },
    {
      label: 'Materials',
      value: totalMaterials,
      icon: BookOpen,
      color: 'bg-purple-500',
      trend: '+24 this month',
    },
    {
      label: 'Active Sessions',
      value: totalSessions,
      icon: Calendar,
      color: 'bg-amber-500',
      trend: '+8 new',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
            Admin Dashboard 👨‍💼
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Monitor platform activity and manage content verification.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button
            variant="secondary"
            onClick={() => navigate('/admin/moderation')}
          >
            Moderation Panel
          </Button>
          <Button
            leftIcon={<CheckCircle className="h-4 w-4" />}
            onClick={() => navigate('/admin/verify')}
          >
            Verify Content
          </Button>
        </div>
      </div>

      {/* Platform Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: index * 0.1,
            }}
            className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div
                className={`p-3 rounded-lg ${stat.color} bg-opacity-10`}
              >
                <stat.icon className="h-6 w-6" style={{
                  color: stat.color.replace('bg-', '').split('-')[0] === 'blue' ? '#3b82f6' :
                         stat.color.replace('bg-', '').split('-')[0] === 'emerald' ? '#10b981' :
                         stat.color.replace('bg-', '').split('-')[0] === 'purple' ? '#a855f7' :
                         '#f59e0b'
                }} />
              </div>
              <div className="text-right">
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  {stat.trend}
                </p>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              {stat.value}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Priority Items (Left Column) */}
        <div className="lg:col-span-2 space-y-8">
          {/* Pending Verifications */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Pending Content Verifications
              </h2>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                {pendingVerifications + underReview} items
              </span>
            </div>
            {mockMaterials.filter((m) => m.status === 'pending' || m.status === 'under-review').length > 0 ? (
              <div className="space-y-3">
                {mockMaterials
                  .filter((m) => m.status === 'pending' || m.status === 'under-review')
                  .slice(0, 4)
                  .map((material) => (
                    <motion.div
                      key={material.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-amber-200 dark:border-amber-900/30 hover:shadow-md transition-all"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white">
                            {material.title}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            by {getUploaderName(material.uploadedBy)}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                            {material.module} • {material.contentType}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => navigate('/admin/verify')}
                        >
                          Review
                        </Button>
                      </div>
                    </motion.div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-8 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <CheckCircle className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-gray-500">All content verified!</p>
              </div>
            )}
          </div>

          {/* Reported Content */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Reported Content
              </h2>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                {reportedContent.length} pending
              </span>
            </div>
            {reportedContent.length > 0 ? (
              <div className="space-y-3">
                {reportedContent.slice(0, 3).map((report) => (
                  <motion.div
                    key={report.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-red-200 dark:border-red-900/30 hover:shadow-md transition-all"
                  >
                    <div className="flex items-start gap-3">
                      <ShieldAlert className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {report.materialTitle}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          Reason: <span className="font-medium capitalize">{report.reason}</span>
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1 line-clamp-2">
                          {report.description}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => navigate('/admin/moderation')}
                      >
                        Moderate
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <CheckCircle className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-gray-500">No reported content</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Pending Tutor Approvals */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-600" />
              Pending Tutor Approvals
            </h3>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">
              {pendingTutorApprovals}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              New tutors awaiting verification
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/admin/users')}
              className="mt-4 w-full"
            >
              Review Requests
            </Button>
          </div>

          {/* Recent Activity */}
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Recent Activity
            </h2>
            <div className="space-y-3">
              {recentActivity.map((activity) => (
                <div
                  key={activity.id}
                  className="text-sm p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700"
                >
                  <p className="text-gray-900 dark:text-white">
                    <span className="font-medium">{activity.user}</span> {activity.action}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                    {activity.time}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="bg-gradient-to-br from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 p-4 rounded-lg border border-primary-200 dark:border-primary-800">
            <h3 className="font-semibold text-primary-900 dark:text-primary-100 mb-3">
              Verification Status
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-primary-800 dark:text-primary-200">Verified</span>
                <span className="font-bold text-primary-900 dark:text-primary-100">
                  {mockMaterials.filter((m) => m.status === 'verified').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-primary-800 dark:text-primary-200">Pending</span>
                <span className="font-bold text-primary-900 dark:text-primary-100">
                  {pendingVerifications}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-primary-800 dark:text-primary-200">Under Review</span>
                <span className="font-bold text-primary-900 dark:text-primary-100">
                  {underReview}
                </span>
              </div>
              <div className="border-t border-primary-300 dark:border-primary-700 pt-2 mt-2 flex justify-between">
                <span className="text-primary-800 dark:text-primary-200">Rejected</span>
                <span className="font-bold text-primary-900 dark:text-primary-100">
                  {mockMaterials.filter((m) => m.status === 'rejected').length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
