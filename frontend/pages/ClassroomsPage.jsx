import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, Check, Lock, Plus, Search, Unlock, User, X } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { ClassroomCard } from '../components/classrooms/ClassroomCard'
import { CreateClassroomModal } from '../components/classrooms/CreateClassroomModal'
import { showToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import { mockClassrooms } from '../data/mockData'
import {
  getClassroomUpdateEventName,
  respondToInvitation,
} from '../utils/classroomCollaboration'

function readArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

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

function getOwnerName(classroom) {
  return classroom?.ownerName || classroom?.owner || 'Unknown Owner'
}

function getAllClassrooms() {
  try {
    const created = readArray('createdClassrooms')
    const mock = Array.isArray(mockClassrooms) ? mockClassrooms : []
    return [...created, ...mock].filter((c) => c && typeof c === 'object' && c.name)
  } catch {
    return Array.isArray(mockClassrooms) ? mockClassrooms : []
  }
}

export function ClassroomsPage() {
  const { currentUser } = useAuth()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [allClassrooms, setAllClassrooms] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [privacyFilter, setPrivacyFilter] = useState('all')
  const [pendingInvitations, setPendingInvitations] = useState([])

  const refresh = () => {
    const normalized = getAllClassrooms().map(normalizeClassroom).filter(Boolean)
    setAllClassrooms(normalized)

    const userId = currentUser?.id?.toString()
    const invites = readArray('classroomInvitations')
      .filter((inv) => inv?.invitedUserId?.toString() === userId && inv?.status === 'pending')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    setPendingInvitations(invites)
  }

  useEffect(() => {
    refresh()
    const eventName = getClassroomUpdateEventName()
    window.addEventListener(eventName, refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener(eventName, refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [currentUser?.id])

  const joinedClassroomSet = useMemo(() => {
    const uid = currentUser?.id?.toString()
    const joined = readArray('joinedClassrooms')
    return new Set(
      joined
        .filter((item) => item?.userId?.toString() === uid)
        .map((item) => item?.classroomId?.toString()),
    )
  }, [currentUser?.id, allClassrooms.length, pendingInvitations.length])

  const pendingInvitationClassroomSet = useMemo(() => {
    return new Set(pendingInvitations.map((inv) => inv?.classroomId?.toString()))
  }, [pendingInvitations])

  const matchesSearch = (classroom) => {
    const text = searchTerm.trim().toLowerCase()
    if (!text) return true
    const name = (classroom.name || '').toLowerCase()
    const module = (classroom.module || '').toLowerCase()
    return name.includes(text) || module.includes(text)
  }

  const matchesPrivacy = (classroom) => {
    if (privacyFilter === 'all') return true
    return classroom.privacy === privacyFilter
  }

  const myClassrooms = useMemo(() => {
    const uid = currentUser?.id?.toString()
    const userName = (currentUser?.fullName || currentUser?.name || '').toLowerCase()
    return allClassrooms.filter((classroom) => {
      const ownerMatch = (
        classroom?.ownerId?.toString() === uid ||
        getOwnerName(classroom).toLowerCase() === userName
      )
      const joinedMatch = joinedClassroomSet.has(classroom?.id?.toString())
      return (ownerMatch || joinedMatch) && matchesSearch(classroom) && matchesPrivacy(classroom)
    })
  }, [allClassrooms, currentUser?.id, currentUser?.fullName, currentUser?.name, joinedClassroomSet, searchTerm, privacyFilter])

  const sharedClassrooms = useMemo(() => {
    const uid = currentUser?.id?.toString()
    const userName = (currentUser?.fullName || currentUser?.name || '').toLowerCase()

    return allClassrooms.filter((classroom) => {
      const isOwner = (
        classroom?.ownerId?.toString() === uid ||
        getOwnerName(classroom).toLowerCase() === userName
      )
      const isJoined = joinedClassroomSet.has(classroom?.id?.toString())
      const isInvited = pendingInvitationClassroomSet.has(classroom?.id?.toString())
      const isShared = classroom.privacy === 'shared'

      return !isOwner && !isJoined && !isInvited && isShared && matchesSearch(classroom) && matchesPrivacy(classroom)
    })
  }, [allClassrooms, currentUser?.id, currentUser?.fullName, currentUser?.name, joinedClassroomSet, pendingInvitationClassroomSet, searchTerm, privacyFilter])

  const stats = useMemo(() => {
    const total = allClassrooms.length
    const shared = allClassrooms.filter((c) => c.privacy === 'shared').length
    const privateCount = allClassrooms.filter((c) => c.privacy === 'private').length
    return { total, shared, privateCount }
  }, [allClassrooms])

  const handleCreateSuccess = () => {
    refresh()
    setIsCreateModalOpen(false)
  }

  const handleInvitationAction = (invitation, decision) => {
    const result = respondToInvitation({
      classroom: { id: invitation.classroomId },
      user: currentUser,
      decision,
      invitationId: invitation.id,
    })

    if (!result.ok) {
      showToast('Unable to update invitation response.', 'error')
      return
    }

    if (decision === 'accept') {
      showToast(`You joined ${invitation.classroomName}! Added to your calendar.`, 'success')
    } else {
      showToast('Invitation declined.', 'info')
    }

    refresh()
  }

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
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">My Classrooms</h2>
        {myClassrooms.length === 0 ? (
          <div className="text-center py-10 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-400">No joined or owned classrooms yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {myClassrooms.map((classroom, index) => (
              <motion.div
                key={classroom.id || index}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <ClassroomCard
                  classroom={classroom}
                  onActionComplete={refresh}
                />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Pending Invitations</h2>
        <AnimatePresence>
          {pendingInvitations.length === 0 ? (
            <motion.div
              key="empty-invites"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="text-center py-10 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700"
            >
              <p className="text-gray-600 dark:text-gray-400">No pending invitations.</p>
            </motion.div>
          ) : (
            pendingInvitations.map((invitation) => (
              <motion.div
                key={invitation.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{invitation.classroomName}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">{invitation.classroomModule}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 inline-flex items-center gap-1">
                      <User className="h-4 w-4" />
                      Invited by {invitation.invitedByName}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 min-w-[220px]">
                    <Button
                      className="w-full bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => handleInvitationAction(invitation, 'accept')}
                      leftIcon={<Check className="h-4 w-4" />}
                    >
                      Accept
                    </Button>
                    <Button
                      className="w-full border border-red-300 text-red-600 hover:bg-red-50 dark:border-red-700 dark:text-red-300"
                      variant="secondary"
                      onClick={() => handleInvitationAction(invitation, 'reject')}
                      leftIcon={<X className="h-4 w-4" />}
                    >
                      Decline
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Shared Classrooms</h2>
        {sharedClassrooms.length === 0 ? (
          <div className="text-center py-10 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-400">No shared classrooms available.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {sharedClassrooms.map((classroom, index) => (
              <motion.div
                key={classroom.id || index}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                <ClassroomCard
                  classroom={classroom}
                  onActionComplete={refresh}
                />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <CreateClassroomModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />
    </div>
  )
}
