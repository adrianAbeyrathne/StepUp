import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Users, Lock, Unlock, BookOpen } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { ClassroomCard } from '../components/classrooms/ClassroomCard'
import { CreateClassroomModal } from '../components/classrooms/CreateClassroomModal'
import { mockClassrooms } from '../data/mockData'
import { useAuth } from '../context/AuthContext'

export function ClassroomsPage() {
  const { user } = useAuth()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [allClassrooms, setAllClassrooms] = useState([])

  const loadClassrooms = () => {
    try {
      // Load user-created classrooms from localStorage
      let created = []
      try {
        const raw = localStorage.getItem('createdClassrooms')
        if (raw) {
          const parsed = JSON.parse(raw)
          created = Array.isArray(parsed) ? parsed : []
        }
      } catch {
        created = []
      }

      // Load mock classrooms safely
      const mock = Array.isArray(mockClassrooms) ? mockClassrooms : []

      // Combine — created ones first, then mock
      setAllClassrooms([...created, ...mock])
    } catch {
      const mock = Array.isArray(mockClassrooms) ? mockClassrooms : []
      setAllClassrooms(mock)
    }
  }

  useEffect(() => {
    loadClassrooms()
  }, [])

  // Filter classrooms to show:
  // 1. Classrooms the logged-in user created (from localStorage)
  // 2. Mock classrooms — always show all of them
  const myClassrooms = allClassrooms.filter((c) => {
    if (!c) return false

    // Always show mock classrooms (they have an 'id' starting with 'c')
    // Check if this is a mock classroom by checking if id is c1, c2, c3 etc
    const isMockClassroom = mockClassrooms.some((mc) => mc.id === c.id)
    if (isMockClassroom) return true

    // For user-created classrooms, check ownership
    const ownerField = (
      c.owner ||
      c.ownerName ||
      ''
    ).toLowerCase().trim()

    const currentUserName = (
      user?.fullName ||
      user?.name ||
      ''
    ).toLowerCase().trim()

    // Show if the current user is the owner
    if (ownerField && currentUserName && ownerField === currentUserName) {
      return true
    }

    // Show if user is in members array (for classrooms with members as array)
    if (c.members && Array.isArray(c.members)) {
      return c.members.some(
        (m) => m?.userId === user?.id || m?.userName === user?.fullName
      )
    }

    // If no user is logged in, still show created classrooms
    if (!user) return true

    return false
  })

  const handleCreateSuccess = () => {
    loadClassrooms()
    setIsCreateModalOpen(false)
  }

  // Count stats
  const sharedCount = myClassrooms.filter(
    (c) => (c.privacy || '').toLowerCase() === 'shared'
  ).length

  const privateCount = myClassrooms.filter(
    (c) => (c.privacy || '').toLowerCase() === 'private'
  ).length

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">
            My Classrooms
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Join study groups, work on projects, and learn together.
          </p>
        </div>
        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setIsCreateModalOpen(true)}
        >
          Create Classroom
        </Button>
      </div>

      {/* Stats Row */}
      {myClassrooms.length > 0 && (
        <div className="flex gap-3 flex-wrap">
          <div className="flex items-center gap-2 px-4 py-2 bg-primary-50 dark:bg-primary-900/20 rounded-lg border border-primary-100 dark:border-primary-800">
            <BookOpen className="h-4 w-4 text-primary-600 dark:text-primary-400" />
            <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
              {myClassrooms.length}{' '}
              {myClassrooms.length === 1 ? 'Classroom' : 'Classrooms'}
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-100 dark:border-emerald-800">
            <Unlock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              {sharedCount} Shared
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <Lock className="h-4 w-4 text-gray-600 dark:text-gray-400" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {privateCount} Private
            </span>
          </div>
        </div>
      )}

      {/* Classrooms Grid */}
      <AnimatePresence mode="wait">
        {myClassrooms.length > 0 ? (
          <motion.div
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
          >
            {myClassrooms.map((classroom, index) => (
              <motion.div
                key={classroom.id || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <ClassroomCard classroom={classroom} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700"
          >
            <div className="flex justify-center mb-4">
              <div className="p-4 bg-primary-50 dark:bg-primary-900/20 rounded-full">
                <BookOpen className="h-10 w-10 text-primary-400" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              No Classrooms Yet
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mt-1 mb-6">
              Create your first classroom to start collaborating with peers.
            </p>
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setIsCreateModalOpen(true)}
            >
              Create Your First Classroom
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Classroom Modal */}
      <CreateClassroomModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />
    </div>
  )
}