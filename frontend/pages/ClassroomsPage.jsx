import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { ClassroomCard } from '../components/classrooms/ClassroomCard'
import { CreateClassroomModal } from '../components/classrooms/CreateClassroomModal'
import { mockClassrooms } from '../data/mockData'
import { useAuth } from '../context/AuthContext'

export function ClassroomsPage() {
  const { user } = useAuth()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  // Get all classrooms (mock + created from localStorage)
  const allClassrooms = useMemo(() => {
    const createdClassrooms = JSON.parse(localStorage.getItem('createdClassrooms') || '[]')
    return [...createdClassrooms, ...mockClassrooms]
  }, [])

  // Only show classrooms the user is a member of or created
  const myClassrooms = allClassrooms.filter((c) => {
    // User is the owner (created this classroom)
    if (c.owner === user?.fullName) {
      return true
    }
    // For mock classrooms, check if user is in members array
    if (c.members && Array.isArray(c.members)) {
      return c.members.some((m) => m.userId === user?.id)
    }
    return false
  })

  const handleCreateSuccess = () => {
    setIsCreateModalOpen(false)
  }

  return (
    <div className="space-y-6">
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

      {myClassrooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {myClassrooms.map((classroom, index) => (
            <motion.div
              key={classroom.id}
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                delay: index * 0.05,
              }}
            >
              <ClassroomCard classroom={classroom} />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">
            You haven't joined any classrooms yet
          </h3>
          <p className="text-gray-500 mt-1 mb-4">
            Create your first classroom to get started.
          </p>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            Create Classroom
          </Button>
        </div>
      )}

      <CreateClassroomModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />
    </div>
  )
}
