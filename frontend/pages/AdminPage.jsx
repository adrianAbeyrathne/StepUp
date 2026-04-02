import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, BarChart3, Shield, FileCheck, Users, TrendingUp } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { AdminDashboard } from '../components/dashboards/AdminDashboard'
import { ContentVerificationPanel } from '../components/dashboards/ContentVerificationPanel'
import { ModerationPanel } from '../components/dashboards/ModerationPanel'
import { UserManagementPanel } from '../components/dashboards/UserManagementPanel'
import { AnalyticsPanel } from '../components/dashboards/AnalyticsPanel'

export function AdminPage() {
  const navigate = useNavigate()
  const { isTutor, isAdmin } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'overview'

  // Check authorization
  const isAuthorized = isTutor || isAdmin

  // If not authorized, show access denied
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="max-w-md w-full mx-auto px-4 py-8">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-3">
              <AlertCircle className="h-6 w-6 text-red-600" />
              <h2 className="text-lg font-semibold text-red-600">Access Denied</h2>
            </div>
            <p className="text-red-700 dark:text-red-200 mb-6">
              Only tutors and admins can access the admin dashboard.
            </p>
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    )
  }

  const tabs = [
    {
      id: 'overview',
      label: 'Dashboard Overview',
      icon: BarChart3,
      component: AdminDashboard,
    },
    {
      id: 'verify',
      label: 'Verify Content',
      icon: FileCheck,
      component: ContentVerificationPanel,
    },
    {
      id: 'moderation',
      label: 'Moderation',
      icon: Shield,
      component: ModerationPanel,
    },
    {
      id: 'users',
      label: 'Users',
      icon: Users,
      component: UserManagementPanel,
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: TrendingUp,
      component: AnalyticsPanel,
    },
  ]

  const handleTabChange = (tabId) => {
    setSearchParams({ tab: tabId })
  }

  const ActiveComponent = tabs.find((tab) => tab.id === activeTab)?.component

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="mb-8 border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-6 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`
                    inline-flex items-center gap-2 whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors
                    ${
                      isActive
                        ? 'border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400'
                        : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200'
                    }
                  `}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Content */}
        {ActiveComponent ? <ActiveComponent /> : null}
      </div>
    </div>
  )
}
