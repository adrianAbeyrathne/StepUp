import { motion } from 'framer-motion'
import {
  Upload,
  BookOpen,
  Clock,
  ShieldCheck,
  TrendingUp,
  Bell,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { mockMaterials, mockNotifications } from '../data/mockData'
import { MaterialCard } from '../components/materials/MaterialCard'
import { Button } from '../components/ui/Button'
import { useNavigate } from 'react-router-dom'

export function Dashboard() {
  const { currentUser, isStudent, isAdmin } = useAuth()
  const navigate = useNavigate()

  const stats = [
    {
      label: 'Total Materials',
      value: '1,248',
      icon: BookOpen,
      color: 'bg-blue-500',
    },
    {
      label: 'Verified',
      value: '856',
      icon: ShieldCheck,
      color: 'bg-emerald-500',
    },
    {
      label: 'Pending Review',
      value: '42',
      icon: Clock,
      color: 'bg-amber-500',
    },
  ]

  if (isStudent) {
    stats.push({
      label: 'Trust Score',
      value: `${currentUser.trustScore}/100`,
      icon: TrendingUp,
      color: 'bg-violet-500',
    })
  }

  const recentMaterials = mockMaterials.slice(0, 4)

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
            Welcome back, {(currentUser.fullName || currentUser.name || 'User').split(' ')[0]}! 👋
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Here's what's happening in your academic circle today.
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => navigate('/library')}>
            Browse Library
          </Button>
          <Button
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
            className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <div
                className={`p-3 rounded-lg ${stat.color} bg-opacity-10 text-${stat.color.split('-')[1]}-600`}
              >
                <stat.icon className="h-6 w-6" />
              </div>
              {stat.label === 'Trust Score' && (
                <div className="h-1.5 w-16 bg-gray-100 rounded-full overflow-hidden">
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
        {/* Recent Materials */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Recent Uploads
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/library')}
            >
              View All
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentMaterials.map((material) => (
              <MaterialCard key={material.id} material={material} />
            ))}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Recent Activity
          </h2>
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <div className="space-y-6">
              {mockNotifications.map((notification, index) => (
                <div key={notification.id} className="flex gap-4 relative">
                  {index !== mockNotifications.length - 1 && (
                    <div className="absolute left-[11px] top-8 bottom-[-24px] w-0.5 bg-gray-100 dark:bg-gray-700" />
                  )}
                  <div className="relative z-10 bg-primary-50 dark:bg-primary-900/20 p-1.5 rounded-full h-fit">
                    <Bell className="h-3 w-3 text-primary-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {notification.title}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {notification.message}
                    </p>
                    <span className="text-[10px] text-gray-400 mt-1 block">
                      {new Date(notification.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
