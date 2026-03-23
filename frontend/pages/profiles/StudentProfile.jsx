import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import {
  Settings,
  MapPin,
  Calendar,
  ShieldCheck,
  BookOpen,
  Users,
  Clock,
  Award,
  Mail,
  Hash,
} from 'lucide-react'
import { mockMaterials, mockClassrooms, mockSessions } from '../../data/mockData'

export function StudentProfile() {
  const { currentUser } = useAuth()

  // Calculate student statistics
  const uploadedMaterials = mockMaterials.filter(
    (m) => m.uploadedBy.id === currentUser.id,
  ).length
  const enrolledClassrooms = mockClassrooms.filter((c) =>
    c.members.some((m) => m.userId === currentUser.id),
  ).length
  const bookedSessions = mockSessions.filter((s) =>
    s.attendees.some((a) => a.id === currentUser.id),
  ).length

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
                  Student Profile
                </p>
              </div>
              <Button
                variant="secondary"
                leftIcon={<Settings className="h-4 w-4" />}
              >
                Edit Profile
              </Button>
            </div>

            {/* Trust Score */}
            <div className="bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  <span className="font-semibold text-gray-900 dark:text-white">
                    Trust Score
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
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                {currentUser.isVerified && (
                  <span className="flex items-center gap-1">
                    <CheckCircle className="h-3 w-3 text-emerald-500" />
                    Email verified • High trust score unlocks advanced features
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Student Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column - Personal Information */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
        >
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Personal Information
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
                Student ID
              </p>
              <p className="font-medium text-gray-900 dark:text-white mt-1">
                STU{String(currentUser.id).toUpperCase().slice(1)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                <Award className="h-4 w-4" />
                Programme
              </p>
              <p className="font-medium text-gray-900 dark:text-white mt-1">
                {currentUser.faculty || 'Information Technology'}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Year of Study
              </p>
              <p className="font-medium text-gray-900 dark:text-white mt-1">
                Year {currentUser.year || 1}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                University
              </p>
              <p className="font-medium text-gray-900 dark:text-white mt-1">
                {currentUser.university || 'University of Colombo'}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Right Column - Statistics */}
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
        >
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Learning Statistics
          </h2>
          <div className="space-y-4">
            {/* Materials Uploaded */}
            <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Materials Uploaded
                  </p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {uploadedMaterials}
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {uploadedMaterials}
              </span>
            </div>

            {/* Classrooms Enrolled */}
            <div className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Classrooms Enrolled
                  </p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {enrolledClassrooms}
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {enrolledClassrooms}
              </span>
            </div>

            {/* Sessions Booked */}
            <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Sessions Booked
                  </p>
                  <p className="font-bold text-gray-900 dark:text-white">
                    {bookedSessions}
                  </p>
                </div>
              </div>
              <span className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {bookedSessions}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bio Section */}
      {currentUser.bio && (
        <motion.div
          variants={itemVariants}
          className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6"
        >
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            About Me
          </h2>
          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
            {currentUser.bio}
          </p>
        </motion.div>
      )}
    </motion.div>
  )
}

function CheckCircle(props) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  )
}
