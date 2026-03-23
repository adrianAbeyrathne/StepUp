import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, BarChart3, Shield, FileCheck, Users, TrendingUp } from 'lucide-react'
import { AdminDashboard } from '../components/dashboards/AdminDashboard'
import { ContentVerificationPanel } from '../components/dashboards/ContentVerificationPanel'
import { ModerationPanel } from '../components/dashboards/ModerationPanel'
import { UserManagementPanel } from '../components/dashboards/UserManagementPanel'
import { AnalyticsPanel } from '../components/dashboards/AnalyticsPanel'

export function AdminPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'overview'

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
