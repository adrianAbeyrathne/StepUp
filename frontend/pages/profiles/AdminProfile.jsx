import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import {
  Settings,
  ShieldCheck,
  Calendar,
  Mail,
  Hash,
  Award,
  AlertTriangle,
  CheckCircle,
  Users,
  FileText,
  Activity,
  BarChart3,
} from 'lucide-react'
import { mockReports, mockMaterials } from '../../data/mockData'

export function AdminProfile() {
  const { currentUser } = useAuth()

  // Calculate moderation statistics
  const pendingReports = mockReports.filter((r) => r.status === 'pending').length
  const resolvedReports = mockReports.filter((r) => r.status === 'resolved').length
  const pendingVerifications = mockMaterials.filter(
    (m) => m.status === 'pending' || m.status === 'under-review',
  ).length
  const verifiedMaterials = mockMaterials.filter(
    (m) => m.status === 'verified',
  ).length

  // Mock moderation activity
  const moderationActivity = [
    { label: 'Reports Reviewed', value: resolvedReports },
    { label: 'Content Verified', value: verifiedMaterials },
    { label: 'Users Managed', value: 25 },
    { label: 'Pending Actions', value: pendingReports + pendingVerifications },
  ]

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3 },
    },
  }

  return (
    <motion.div
      className="max-w-4xl mx-auto space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header Section */}
      <motion.div
        variants={itemVariants}
        className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 md:p-8"
      >
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <Avatar
            name={currentUser.fullName || currentUser.name || 'User'}
            src={currentUser.avatar}
            size="lg"
            className="w-24 h-24 text-2xl"
          />

          <div className="flex-1">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
                  {currentUser.fullName || currentUser.name || 'User'}
                </h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                  Platform Administrator
                </p>
              </div>
              <Button
                variant="secondary"
                leftIcon={<Settings className="h-4 w-4" />}
              >
                Edit Profile
              </Button>
            </div>

            {/* Admin Status Badge */}
            <div className="flex items-center gap-4 mb-4 flex-wrap">
              <div className="flex items-center gap-1.5 bg-purple-50 dark:bg-purple-900/20 px-3 py-1.5 rounded-full">
                <Award className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                <span className="text-sm font-semibold text-purple-700 dark:text-purple-300">
                  System Administrator
                </span>
              </div>
              {currentUser.isVerified && (
                <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    Verified Admin
                  </span>
                </div>
              )}
            </div>

            {/* Admin Authority Score */}
            <div className="bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  <span className="font-semibold text-gray-900 dark:text-white">
                    Authority Level
                  </span>
                </div>
                <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {currentUser.trustScore}/100
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-purple-500 to-purple-600 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: `${currentUser.trustScore}%`,
                  }}
                />
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                Full platform administrator with all permissions
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Admin Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column - Administrative Information */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
        >
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Administrative Information
          </h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email
              </p>
              <p className="font-medium text-gray-900 dark:text-white mt-1">
                {currentUser.email}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                <Hash className="h-4 w-4" />
                Admin ID
              </p>
              <p className="font-medium text-gray-900 dark:text-white mt-1">
                ADM{String(currentUser.id).toUpperCase().slice(1)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                <Award className="h-4 w-4" />
                Role Title
              </p>
              <p className="font-medium text-gray-900 dark:text-white mt-1">
                Platform Administrator
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Permissions
              </p>
              <div className="mt-2 space-y-1">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  ✓ User Management
                </p>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  ✓ Content Verification
                </p>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  ✓ Report Moderation
                </p>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  ✓ Analytics & Reporting
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Column - Moderation Activity Summary */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
        >
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Activity Summary
          </h2>
          <div className="space-y-3">
            {/* Reports Handled */}
            <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Reports Resolved
                  </p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {resolvedReports}
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold text-red-600 dark:text-red-400">
                {resolvedReports}
              </span>
            </div>

            {/* Content Verified */}
            <div className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Content Verified
                  </p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {verifiedMaterials}
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {verifiedMaterials}
              </span>
            </div>

            {/* Pending Actions */}
            <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
              <div className="flex items-center gap-3">
                <Activity className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Pending Actions
                  </p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {pendingReports + pendingVerifications}
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {pendingReports + pendingVerifications}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Platform Control Panel */}
      <motion.div
        variants={itemVariants}
        className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl border border-purple-200 dark:border-purple-800 p-6"
      >
        <h2 className="text-lg font-bold text-purple-900 dark:text-purple-100 mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          Platform Control
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              System Status
            </span>
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              ✓ Operational
            </span>
          </div>
          <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Database
            </span>
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              ✓ Connected
            </span>
          </div>
          <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              API Health
            </span>
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              ✓ OK
            </span>
          </div>
          <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Last Sync
            </span>
            <span className="text-sm font-bold text-gray-600 dark:text-gray-400">
              2 min ago
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
