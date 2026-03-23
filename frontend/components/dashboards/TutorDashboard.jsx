import { motion } from 'framer-motion'
import {
  Upload,
  DollarSign,
  Users,
  BookOpen,
  Clock,
  Calendar,
  ArrowRight,
  TrendingUp,
  CheckCircle,
} from 'lucide-react'
import { Button } from '../ui/Button'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { mockSessions, mockMaterials } from '../../data/mockData'

export function TutorDashboard() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()

  // Get tutor's scheduled sessions
  const myScheduledSessions = mockSessions.filter((s) => s.tutorId === currentUser.id)

  // Get tutor's uploaded materials
  const myMaterials = mockMaterials.filter((m) => m.uploadedBy.id === currentUser.id)

  // Calculate earnings (mock)
  const totalEarnings = myScheduledSessions.reduce((sum, s) => sum + s.price, 0)
  const totalStudents = new Set(myScheduledSessions.flatMap((s) => s.enrolledStudents)).size

  // Count verified materials
  const verifiedCount = myMaterials.filter((m) => m.status === 'verified').length
  const pendingCount = myMaterials.filter((m) => m.status === 'pending').length

  const stats = [
    {
      label: 'Total Earnings',
      value: `Rs. ${totalEarnings.toLocaleString()}`,
      icon: DollarSign,
      color: 'bg-emerald-500',
    },
    {
      label: 'Students Booked',
      value: totalStudents,
      icon: Users,
      color: 'bg-blue-500',
    },
    {
      label: 'Materials Uploaded',
      value: myMaterials.length,
      icon: BookOpen,
      color: 'bg-purple-500',
    },
    {
      label: 'Verified Content',
      value: verifiedCount,
      icon: CheckCircle,
      color: 'bg-amber-500',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
            Welcome back, {(currentUser.fullName || currentUser.name || 'User').split(' ')[0]}! 👋
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Manage your sessions, materials, and earnings.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button
            leftIcon={<Calendar className="h-4 w-4" />}
            onClick={() => navigate('/sessions')}
          >
            Schedule Session
          </Button>
          <Button
            variant="secondary"
            leftIcon={<Upload className="h-4 w-4" />}
            onClick={() => navigate('/upload')}
          >
            Upload Material
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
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
                  color: stat.color.replace('bg-', '').split('-')[0] === 'emerald' ? '#10b981' :
                         stat.color.replace('bg-', '').split('-')[0] === 'blue' ? '#3b82f6' :
                         stat.color.replace('bg-', '').split('-')[0] === 'purple' ? '#a855f7' :
                         '#f59e0b'
                }} />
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
        {/* My Scheduled Sessions */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              My Scheduled Sessions
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/sessions')}
            >
              View All
            </Button>
          </div>
          {myScheduledSessions.length > 0 ? (
            <div className="space-y-4">
              {myScheduledSessions.slice(0, 4).map((session) => (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {session.title}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {session.description}
                      </p>
                      <div className="flex gap-4 mt-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(session.date).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {session.time}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {session.enrolledStudents.length}/{session.maxStudents}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                        Rs. {session.price}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">per session</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
              <Calendar className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">No scheduled sessions yet</p>
              <Button
                size="sm"
                onClick={() => navigate('/sessions')}
                className="mt-4"
              >
                Schedule Your First Session
              </Button>
            </div>
          )}
        </div>

        {/* Sidebar: Materials & Status */}
        <div className="space-y-6">
          {/* My Materials */}
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              My Uploaded Materials
            </h2>
            {myMaterials.length > 0 ? (
              <div className="space-y-3">
                {myMaterials.slice(0, 5).map((material) => (
                  <div
                    key={material.id}
                    className="p-3 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-start justify-between Gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-gray-900 dark:text-white line-clamp-1">
                          {material.title}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {material.module}
                        </p>
                      </div>
                      <span className={`flex-shrink-0 text-xs px-2 py-1 rounded-full ${
                        material.status === 'verified'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : material.status === 'pending'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {material.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <p className="text-sm text-gray-500">No materials uploaded</p>
              </div>
            )}
          </div>

          {/* Status Summary */}
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
              Content Status
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between p-2 rounded bg-emerald-50 dark:bg-emerald-900/20">
                <span className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle className="h-4 w-4" />
                  Verified
                </span>
                <span className="font-semibold">{verifiedCount}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-amber-50 dark:bg-amber-900/20">
                <span className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                  <Clock className="h-4 w-4" />
                  Pending
                </span>
                <span className="font-semibold">{pendingCount}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
