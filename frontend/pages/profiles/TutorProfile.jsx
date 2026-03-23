import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import {
  Settings,
  Star,
  Calendar,
  ShieldCheck,
  Users,
  Zap,
  Mail,
  Hash,
  Award,
  TrendingUp,
  MessageCircle,
} from 'lucide-react'
import { mockSessions, mockReviews } from '../../data/mockData'

export function TutorProfile() {
  const { currentUser } = useAuth()

  // Calculate tutor statistics
  const conductedSessions = mockSessions.filter(
    (s) => s.tutorId === currentUser.id,
  ).length
  const tutorReviews = mockReviews?.filter(
    (r) => r.tutorId === currentUser.id,
  ) || []
  const averageRating =
    tutorReviews.length > 0
      ? (
          tutorReviews.reduce((sum, r) => sum + r.rating, 0) /
          tutorReviews.length
        ).toFixed(1)
      : 0
  const totalEarnings = conductedSessions * 500 // Mock: 500 per session

  // Mock specialization modules
  const specializationModules = ['Data Structures', 'Algorithms', 'Web Development']

  // Mock review summary
  const reviewSummary = {
    excellent: tutorReviews.filter((r) => r.rating === 5).length,
    good: tutorReviews.filter((r) => r.rating === 4).length,
    average: tutorReviews.filter((r) => r.rating === 3).length,
  }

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
                  Expert Tutor
                </p>
              </div>
              <Button
                variant="secondary"
                leftIcon={<Settings className="h-4 w-4" />}
              >
                Edit Profile
              </Button>
            </div>

            {/* Professional Badge & Rating */}
            <div className="flex items-center gap-4 mb-4 flex-wrap">
              {currentUser.isVerified && (
                <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    Verified Tutor
                  </span>
                </div>
              )}
              <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-900/20 px-3 py-1.5 rounded-full">
                <Star className="h-4 w-4 text-amber-500 fill-current" />
                <span className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                  {averageRating} ({tutorReviews.length} reviews)
                </span>
              </div>
            </div>

            {/* Trust Score */}
            <div className="bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  <span className="font-semibold text-gray-900 dark:text-white">
                    Professional Score
                  </span>
                </div>
                <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                  {currentUser.trustScore}/100
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-primary-500 to-primary-600 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: `${currentUser.trustScore}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Professional Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column - Professional Information */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
        >
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Professional Information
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
                Tutor ID
              </p>
              <p className="font-medium text-gray-900 dark:text-white mt-1">
                TUT{String(currentUser.id).toUpperCase().slice(1)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Specialization Modules
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                {specializationModules.map((module, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-sm font-medium"
                  >
                    {module}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Column - Performance Metrics */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
        >
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Performance Metrics
          </h2>
          <div className="space-y-4">
            {/* Sessions Conducted */}
            <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Sessions Conducted
                  </p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {conductedSessions}
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {conductedSessions}
              </span>
            </div>

            {/* Rating */}
            <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
              <div className="flex items-center gap-3">
                <Star className="h-5 w-5 text-amber-500 fill-current" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Average Rating
                  </p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {averageRating}/5.0
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold text-amber-500">
                ★ {averageRating}
              </span>
            </div>

            {/* Total Earnings */}
            <div className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
              <div className="flex items-center gap-3">
                <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Total Earnings
                  </p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    Rs. {totalEarnings.toLocaleString()}
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                Rs. {totalEarnings.toLocaleString()}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Review Summary */}
      <motion.div
        variants={itemVariants}
        className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
      >
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <MessageCircle className="h-5 w-5" />
          Review Summary
        </h2>
        {tutorReviews.length > 0 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                  <Star className="h-4 w-4 text-emerald-500 fill-current" />
                  Excellent (5 stars)
                </p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  {reviewSummary.excellent}
                </p>
              </div>
              <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                  <Star className="h-4 w-4 text-amber-500 fill-current" />
                  Good (4 stars)
                </p>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                  {reviewSummary.good}
                </p>
              </div>
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                  <Star className="h-4 w-4 text-blue-500 fill-current" />
                  Average (3 stars)
                </p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                  {reviewSummary.average}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-gray-600 dark:text-gray-400">
            No reviews yet. Start conducting sessions to receive reviews!
          </p>
        )}
      </motion.div>
    </motion.div>
  )
}
