import { motion } from 'framer-motion'
import {
  Upload,
  BookOpen,
  Clock,
  Users,
  Zap,
  Bell,
  Calendar,
  ArrowRight,
} from 'lucide-react'
import { Button } from '../ui/Button'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { mockSessions, mockClassrooms, mockMaterials, mockNotifications } from '../../data/mockData'

export function StudentDashboard() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()

  // Get user's enrolled sessions (upcoming)
  const enrolledSessions = mockSessions.filter((s) =>
    s.enrolledStudents.includes(currentUser.id),
  )

  // Get user's classrooms
  const myClassrooms = mockClassrooms.filter((c) =>
    c.members.some((m) => m.userId === currentUser.id),
  )

  // Get user's notifications
  const userNotifications = mockNotifications.filter((n) => n.userId === currentUser.id).slice(0, 5)

  // Get recent materials
  const recentMaterials = mockMaterials.slice(0, 4)

  const stats = [
    {
      label: 'Enrolled Sessions',
      value: enrolledSessions.length,
      icon: Calendar,
      color: 'bg-blue-500',
    },
    {
      label: 'My Classrooms',
      value: myClassrooms.length,
      icon: Users,
      color: 'bg-emerald-500',
    },
    {
      label: 'Materials Uploaded',
      value: '12',
      icon: BookOpen,
      color: 'bg-amber-500',
    },
    {
      label: 'Trust Score',
      value: `${currentUser.trustScore}/100`,
      icon: Zap,
      color: 'bg-violet-500',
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
            Here's your learning dashboard. Keep up with your courses and sessions.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/classrooms')}
          >
            Join Classroom
          </Button>
          <Button
            size="sm"
            leftIcon={<Upload className="h-4 w-4" />}
            onClick={() => navigate('/upload')}
          >
            Upload Material
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/library')}
          >
            Browse Library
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
                  color: stat.color.replace('bg-', '').split('-')[0] === 'blue' ? '#3b82f6' :
                         stat.color.replace('bg-', '').split('-')[0] === 'emerald' ? '#10b981' :
                         stat.color.replace('bg-', '').split('-')[0] === 'amber' ? '#f59e0b' :
                         '#8b5cf6'
                }} />
              </div>
              {stat.label === 'Trust Score' && (
                <div className="h-1.5 w-16 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-violet-500"
                    style={{
                      width: `${currentUser.trustScore}%`,
                    }}
                  />
                </div>
              )}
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
        {/* My Enrolled Sessions */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              My Enrolled Sessions
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/sessions')}
            >
              View All
            </Button>
          </div>
          {enrolledSessions.length > 0 ? (
            <div className="space-y-4">
              {enrolledSessions.slice(0, 3).map((session) => (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {session.title}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {session.tutorName}
                      </p>
                      <div className="flex gap-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(session.date).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {session.time}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate('/sessions')}
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
              <Calendar className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">No enrolled sessions yet</p>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate('/sessions')}
                className="mt-2"
              >
                Browse Sessions
              </Button>
            </div>
          )}
        </div>

        {/* Sidebar: Classrooms & Notifications */}
        <div className="space-y-6">
          {/* My Classrooms */}
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              My Classrooms
            </h2>
            {myClassrooms.length > 0 ? (
              <div className="space-y-2">
                {myClassrooms.slice(0, 4).map((classroom) => (
                  <button
                    key={classroom.id}
                    onClick={() => navigate(`/classrooms/${classroom.id}`)}
                    className="w-full text-left p-3 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-primary-400 hover:shadow-sm transition-all"
                  >
                    <p className="font-medium text-sm text-gray-900 dark:text-white line-clamp-1">
                      {classroom.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {classroom.memberCount} members
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                <p className="text-sm text-gray-500">No classrooms yet</p>
              </div>
            )}
          </div>

          {/* Notifications */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Notifications
              </h2>
              <Bell className="h-5 w-5 text-primary-600" />
            </div>
            <div className="space-y-3">
              {userNotifications.length > 0 ? (
                userNotifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-3 rounded-lg border text-sm ${
                      notification.isRead
                        ? 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                        : 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-700'
                    }`}
                  >
                    <p className="font-medium text-gray-900 dark:text-white">
                      {notification.title}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                      {notification.message}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">
                  No notifications
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Materials in My Modules */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Recent Materials in Library
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/library')}
          >
            View All
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {recentMaterials.map((material) => (
            <motion.div
              key={material.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition-all cursor-pointer"
              onClick={() => navigate('/library')}
            >
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                  {material.contentType.toUpperCase()}
                </span>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  material.status === 'verified'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                }`}>
                  {material.status}
                </span>
              </div>
              <h3 className="font-medium text-sm text-gray-900 dark:text-white line-clamp-2">
                {material.title}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                {material.module}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
