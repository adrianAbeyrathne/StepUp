import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  Users,
  FileText,
  MessageSquare,
  Calendar,
  Activity,
  Settings,
  UserPlus,
  Trash2,
  Lock,
  Plus,
  X,
  Clock,
  Loader,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { mockClassrooms, mockMaterials } from '../data/mockData'
import { useAuth } from '../context/AuthContext'
import { InviteMembersModal } from '../components/classrooms/InviteMembersModal'
import { JoinRequestsPanel } from '../components/classrooms/JoinRequestsPanel'
import { MaterialCard } from '../components/materials/MaterialCard'

// Toast Notification
const Toast = ({ message, type = 'success', visible }) => (
  <AnimatePresence>
    {visible && (
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={`fixed top-4 right-4 px-4 py-3 rounded-lg text-white z-50 ${
          type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500'
        }`}
      >
        {message}
      </motion.div>
    )}
  </AnimatePresence>
)

// Main Component
export function ClassroomDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  // First check localStorage for user-created classrooms, then fallback to mock data
  let classroom = null
  try {
    const createdClassroomsRaw = localStorage.getItem('createdClassrooms')
    if (createdClassroomsRaw) {
      const createdClassrooms = JSON.parse(createdClassroomsRaw)
      classroom = Array.isArray(createdClassrooms)
        ? createdClassrooms.find((c) => c.id === id)
        : null
    }
  } catch (e) {
    console.error('Error reading created classrooms:', e)
  }

  // If not found in created, check mock classrooms
  if (!classroom) {
    classroom = mockClassrooms.find((c) => c.id === id)
  }
  
  const [activeTab, setActiveTab] = useState('overview')
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [discussions, setDiscussions] = useState([])
  const [sessions, setSessions] = useState([])
  const [announcements, setAnnouncements] = useState([
    {
      id: 1,
      author: 'Class Instructor',
      content: 'Welcome to our classroom! Let\'s have a great learning experience together.',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      importance: 'normal',
    },
  ])
  const [toastMessage, setToastMessage] = useState('')
  const [toastType, setToastType] = useState('success')
  const [showToast, setShowToast] = useState(false)

  if (!classroom) {
    return (
      <div className="space-y-6">
        <Button
          variant="ghost"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigate('/classrooms')}
        >
          Back to Classrooms
        </Button>
        <div className="text-center py-20">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Classroom not found
          </h1>
        </div>
      </div>
    )
  }

  // Safely check if user is owner
  const isOwner = classroom?.ownerId === currentUser?.id

  // Safely check if user is member (handle if members is undefined or not an array)
  const membersArray = Array.isArray(classroom?.members) ? classroom.members : []
  const isMember = membersArray.some((m) => m?.userId === currentUser?.id)

  // User has access if they're owner or member
  const hasAccess = isOwner || isMember

 if (!hasAccess) {
    return (
      <div className="space-y-6">
        <Button
          variant="ghost"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigate('/classrooms')}
        >
          Back to Classrooms
        </Button>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center max-w-md">
            {classroom.privacy === 'private' ? (
              <>
                <Lock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  This classroom is private
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  You don't have access. Only members can view this classroom.
                </p>
              </>
            ) : (
              <>
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Request Access
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Request access to join this classroom.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  const showToastMessage = (message, type = 'success') => {
    setToastMessage(message)
    setToastType(type)
    setShowToast(true)
    setTimeout(() => setShowToast(false), 3000)
  }

  const handleDiscussionCreate = (title, description) => {
    if (!title.trim() || !description.trim()) {
      showToastMessage('Please fill in all fields', 'error')
      return
    }
    setDiscussions([
      {
        id: `disc-${Date.now()}`,
        title,
        description,
        author: currentUser.name,
        timestamp: new Date(),
        replies: 0,
        views: 0,
      },
      ...discussions,
    ])
    showToastMessage('Discussion created successfully!', 'success')
  }

  const handleSessionSchedule = (title, date, time) => {
    if (!title.trim() || !date || !time) {
      showToastMessage('Please fill in all fields', 'error')
      return
    }
    setSessions([
      {
        id: `sess-${Date.now()}`,
        title,
        date,
        time,
        status: 'scheduled',
        registered: 0,
        maxCapacity: 30,
      },
      ...sessions,
    ])
    showToastMessage('Session scheduled!', 'success')
  }

  const handleAnnouncement = (content, importance) => {
    if (!content.trim()) {
      showToastMessage('Announcement cannot be empty', 'error')
      return
    }
    if (content.length > 300) {
      showToastMessage('Announcement too long (max 300 chars)', 'error')
      return
    }
    setAnnouncements([
      {
        id: `ann-${Date.now()}`,
        author: currentUser.name,
        content,
        timestamp: new Date(),
        importance,
      },
      ...announcements,
    ])
    showToastMessage('Announcement posted!', 'success')
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'discussions', label: 'Discussions', icon: MessageSquare },
    { id: 'sessions', label: 'Live Sessions', icon: Calendar },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'materials', label: 'Materials', icon: FileText },
  ]

  return (
    <div className="space-y-6">
      <Toast message={toastMessage} type={toastType} visible={showToast} />

      {/* Back Button */}
      <Button
        variant="ghost"
        leftIcon={<ArrowLeft className="h-4 w-4" />}
        onClick={() => navigate('/classrooms')}
      >
        Back to Classrooms
      </Button>

      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge>{classroom.module}</Badge>
              <Badge variant={classroom.privacy === 'private' ? 'default' : 'info'}>
                {classroom.privacy === 'private' ? 'Private' : 'Shared'}
              </Badge>
              <span className="text-sm text-gray-500">{classroom.memberCount} members</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {classroom.name}
            </h1>
            <p className="text-gray-600 dark:text-gray-300">{classroom.description}</p>
          </div>
          {isOwner && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={() => setIsInviteModalOpen(true)}
              >
                Invite
              </Button>
              <Button size="sm" variant="secondary" leftIcon={<Settings className="h-4 w-4" />}>
                Settings
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        <nav className="flex space-x-8 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm transition ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                <Icon className="mr-2 h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Announcements */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Announcements
                </h3>
                {isOwner && (
                  <AnnouncementForm onSubmit={handleAnnouncement} />
                )}
                <div className="space-y-3">
                  {announcements.map((ann) => (
                    <motion.div
                      key={ann.id}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`rounded-lg p-4 ${
                        ann.importance === 'urgent'
                          ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                          : ann.importance === 'important'
                          ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
                          : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Avatar name={ann.author} size="sm" />
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white text-sm">
                              {ann.author}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {ann.timestamp.toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        {ann.importance !== 'normal' && (
                          <Badge
                            variant={ann.importance === 'urgent' ? 'danger' : 'warning'}
                            className="text-xs"
                          >
                            {ann.importance.toUpperCase()}
                          </Badge>
                        )}
                      </div>
                      <p className="text-gray-700 dark:text-gray-300 text-sm">{ann.content}</p>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <StatCard label="Total Members" value={classroom.memberCount} />
                <StatCard label="Active Now" value={Math.floor(classroom.memberCount * 0.6)} />
                <StatCard label="Discussions" value={discussions.length} />
                <StatCard label="Sessions" value={sessions.length} />
              </div>
            </div>
          )}

          {/* Discussions Tab */}
          {activeTab === 'discussions' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Class Discussions
                </h3>
                <DiscussionCreateButton onSubmit={handleDiscussionCreate} />
              </div>
              {discussions.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No discussions yet"
                  message="Start a conversation with your classmates!"
                />
              ) : (
                <div className="space-y-3">
                  {discussions.map((discussion) => (
                    <DiscussionItem key={discussion.id} discussion={discussion} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Sessions Tab */}
          {activeTab === 'sessions' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Live Sessions
                </h3>
                {isOwner && <SessionCreateButton onSubmit={handleSessionSchedule} />}
              </div>
              {sessions.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="No upcoming sessions"
                  message="Schedule a study session for this classroom."
                />
              ) : (
                <div className="space-y-3">
                  {sessions.map((session) => (
                    <SessionItem key={session.id} session={session} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Members Tab */}
          {activeTab === 'members' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Classroom Members
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {membersArray.map((member) => (
                    <div
                      key={member.userId}
                      className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Avatar name={member.userName} />
                          <div className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></div>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white text-sm">
                            {member.userName}
                          </p>
                          <p className="text-xs text-gray-500 capitalize">
                            {member.role}
                          </p>
                        </div>
                      </div>
                      {isOwner && member.role !== 'owner' && (
                        <button className="text-gray-400 hover:text-red-500 transition">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Materials Tab */}
          {activeTab === 'materials' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Shared Resources
                </h3>
                <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}>
                  Share Resource
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {mockMaterials.slice(0, 3).map((material) => (
                  <MaterialCard key={material.id} material={material} viewMode="grid" />
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Modals */}
      <InviteMembersModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        classroomId={classroom.id}
      />
    </div>
  )
}

// Helper Components
const StatCard = ({ label, value }) => (
  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
    <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-medium">{label}</p>
    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{value}</p>
  </div>
)

const EmptyState = ({ icon: Icon, title, message }) => (
  <div className="text-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
    <Icon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
    <h3 className="text-lg font-medium text-gray-900 dark:text-white">{title}</h3>
    <p className="text-gray-500 mt-1">{message}</p>
  </div>
)

const DiscussionItem = ({ discussion }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:border-blue-300 dark:hover:border-blue-600 transition-colors cursor-pointer"
  >
    <h4 className="font-semibold text-gray-900 dark:text-white">{discussion.title}</h4>
    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{discussion.description}</p>
    <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 dark:text-gray-400">
      <span>By {discussion.author}</span>
      <span>{discussion.timestamp.toLocaleDateString()}</span>
      <span>{discussion.replies} replies</span>
      <span>{discussion.views} views</span>
    </div>
  </motion.div>
)

const SessionItem = ({ session }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4"
  >
    <div className="flex items-start justify-between mb-3">
      <div>
        <h4 className="font-semibold text-gray-900 dark:text-white">{session.title}</h4>
      </div>
      <Badge variant="success">{session.status}</Badge>
    </div>
    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
      <div className="flex items-center gap-1">
        <Calendar className="h-4 w-4" />
        {new Date(session.date).toLocaleDateString()}
      </div>
      <div className="flex items-center gap-1">
        <Clock className="h-4 w-4" />
        {session.time}
      </div>
      <div className="flex items-center gap-1">
        <Users className="h-4 w-4" />
        {session.registered}/{session.maxCapacity} registered
      </div>
    </div>
    <Button size="sm">Register Now</Button>
  </motion.div>
)

const AnnouncementForm = ({ onSubmit }) => {
  const [content, setContent] = useState('')
  const [importance, setImportance] = useState('normal')

  const handlePost = () => {
    if (content.trim()) {
      onSubmit(content, importance)
      setContent('')
      setImportance('normal')
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 space-y-3">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        maxLength={300}
        rows={3}
        placeholder="Share important updates with your class..."
        className="w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white resize-none"
      />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <select
            value={importance}
            onChange={(e) => setImportance(e.target.value)}
            className="px-3 py-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded text-sm dark:text-white"
          >
            <option value="normal">Normal</option>
            <option value="important">Important</option>
            <option value="urgent">Urgent</option>
          </select>
          <span className="text-xs text-gray-500 dark:text-gray-400">{content.length}/300</span>
        </div>
        <Button size="sm" onClick={handlePost}>
          Post
        </Button>
      </div>
    </div>
  )
}

const DiscussionCreateButton = ({ onSubmit }) => {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isOpen, setIsOpen] = useState(false)

  const handleSubmit = () => {
    onSubmit(title, description)
    setTitle('')
    setDescription('')
    setIsOpen(false)
  }

  return (
    <>
      <Button
        size="sm"
        leftIcon={<Plus className="h-4 w-4" />}
        onClick={() => setIsOpen(true)}
      >
        New Discussion
      </Button>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        >
          <motion.div
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 w-full max-w-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Start a Discussion
              </h2>
              <button onClick={() => setIsOpen(false)}>
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  placeholder="What's your discussion about?"
                  className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                />
                <p className="text-xs text-gray-500 mt-1">{title.length}/100</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Description *
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={500}
                  rows={4}
                  placeholder="Tell us more..."
                  className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white resize-none"
                />
                <p className="text-xs text-gray-500 mt-1">{description.length}/500</p>
              </div>

              <div className="flex gap-3 justify-end">
                <Button variant="secondary" onClick={() => setIsOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit}>Create Discussion</Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </>
  )
}

const SessionCreateButton = ({ onSubmit }) => {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [isOpen, setIsOpen] = useState(false)

  const handleSubmit = () => {
    onSubmit(title, date, time)
    setTitle('')
    setDate('')
    setTime('')
    setIsOpen(false)
  }

  return (
    <>
      <Button
        size="sm"
        leftIcon={<Plus className="h-4 w-4" />}
        onClick={() => setIsOpen(true)}
      >
        Schedule Session
      </Button>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        >
          <motion.div
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 w-full max-w-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Schedule a Session
              </h2>
              <button onClick={() => setIsOpen(false)}>
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekly Study Group"
                  className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                    Time *
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <Button variant="secondary" onClick={() => setIsOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit}>Schedule</Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </>
  )
}
