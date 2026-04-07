import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, Lock, Plus, Search, Unlock, X } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { ClassroomCard } from '../components/classrooms/ClassroomCard'
import { CreateClassroomModal } from '../components/classrooms/CreateClassroomModal'
import { mockClassrooms } from '../data/mockData'
import { getClassroomUpdateEventName } from '../utils/classroomCollaboration'

function normalizeClassroom(item) {
  if (!item || typeof item !== 'object' || !item.id) return null

  const privacy = ((item.privacy || 'shared').toString().toLowerCase() === 'private') ? 'private' : 'shared'
  const memberCount =
    typeof item.memberCount === 'number'
      ? item.memberCount
      : Array.isArray(item.members)
        ? item.members.length
        : typeof item.members === 'number'
          ? item.members
          : 1

  return {
    ...item,
    name: item.name || 'Untitled Classroom',
    module: item.module || 'Unknown Module',
    description: item.description || 'No description provided.',
    privacy,
    tags: Array.isArray(item.tags) ? item.tags : [],
    memberCount,
  }
}

export function ClassroomsPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [allClassrooms, setAllClassrooms] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [privacyFilter, setPrivacyFilter] = useState('all')

  const loadClassrooms = () => {
    try {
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

      const mock = Array.isArray(mockClassrooms) ? mockClassrooms : []

      return [...created, ...mock].filter((c) => c && typeof c === 'object' && c.name)
    } catch {
      return Array.isArray(mockClassrooms) ? mockClassrooms : []
    }
  }

  useEffect(() => {
    const refresh = () => {
      setAllClassrooms(loadClassrooms().map(normalizeClassroom).filter(Boolean))
    }

    refresh()
    const eventName = getClassroomUpdateEventName()
    window.addEventListener(eventName, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(eventName, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const handleCreateSuccess = () => {
    setAllClassrooms(loadClassrooms().map(normalizeClassroom).filter(Boolean))
    setIsCreateModalOpen(false)
  }

  const stats = useMemo(() => {
    const total = allClassrooms.length
    const shared = allClassrooms.filter((c) => c.privacy === 'shared').length
    const privateCount = allClassrooms.filter((c) => c.privacy === 'private').length
    return { total, shared, privateCount }
  }, [allClassrooms])

  const filteredClassrooms = useMemo(() => {
    const text = searchTerm.trim().toLowerCase()

    return allClassrooms.filter((classroom) => {
      if (privacyFilter !== 'all' && classroom.privacy !== privacyFilter) return false
      if (!text) return true

      const name = (classroom.name || '').toLowerCase()
      const module = (classroom.module || '').toLowerCase()
      return name.includes(text) || module.includes(text)
    })
  }, [allClassrooms, privacyFilter, searchTerm])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">Collaborative Classrooms</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Join study groups, collaborate, and learn together.</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateModalOpen(true)}>
          Create Classroom
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2 px-4 py-2 bg-primary-50 dark:bg-primary-900/20 rounded-lg border border-primary-100 dark:border-primary-800">
          <BookOpen className="h-4 w-4 text-primary-600 dark:text-primary-400" />
          <span className="text-sm font-medium text-primary-700 dark:text-primary-300">{stats.total} Total Classrooms</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg border border-emerald-100 dark:border-emerald-800">
          <Unlock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">{stats.shared} Shared</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <Lock className="h-4 w-4 text-gray-600 dark:text-gray-400" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{stats.privateCount} Private</span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="relative max-w-2xl">
          <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by classroom name or module..."
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 pl-9 pr-9 py-2 text-sm text-gray-900 dark:text-white"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            {[
              { key: 'all', label: 'All' },
              { key: 'private', label: 'Private' },
              { key: 'shared', label: 'Shared' },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setPrivacyFilter(item.key)}
                className={`px-3 py-1.5 rounded-full text-sm border ${privacyFilter === item.key ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'}`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="text-sm text-gray-600 dark:text-gray-400">Showing {filteredClassrooms.length} of {allClassrooms.length} classrooms</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {allClassrooms.length === 0 ? (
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
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">No Classrooms Yet</h3>
            <Button className="mt-6" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateModalOpen(true)}>
              Create Your First Classroom
            </Button>
          </motion.div>
        ) : filteredClassrooms.length === 0 ? (
          <motion.div
            key="no-results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700"
          >
            <p className="text-gray-600 dark:text-gray-400">No classrooms match your search/filter.</p>
          </motion.div>
        ) : (
          <motion.div
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
          >
            {filteredClassrooms.map((classroom, index) => (
              <motion.div
                key={classroom.id || index}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <ClassroomCard
                  classroom={classroom}
                  onActionComplete={() => setAllClassrooms(loadClassrooms().map(normalizeClassroom).filter(Boolean))}
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <CreateClassroomModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />
    </div>
  )
}

