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
  Pin,
  ThumbsUp,
  MessageCircle,
  Plus,
  Lock,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { mockClassrooms, mockMaterials } from '../data/mockData'
import { useAuth } from '../context/AuthContext'
import { InviteMembersModal } from '../components/classrooms/InviteMembersModal'
import { JoinRequestsPanel } from '../components/classrooms/JoinRequestsPanel'
import { MaterialCard } from '../components/materials/MaterialCard'

export function ClassroomDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const [activeTab, setActiveTab] = useState('members')
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)

  const classroom = mockClassrooms.find((c) => c.id === id)

  if (!classroom) {
    return <div className="text-center py-20">Classroom not found</div>
  }

  const isOwner = classroom.ownerId === currentUser.id
  const isMember = classroom.members.some((m) => m.userId === currentUser.id)
  const hasAccess = isOwner || isMember
  const classroomMaterials = mockMaterials.slice(0, 3) // Mock filter

  // Handle access denial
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
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  You don't have access to this classroom. Only the owner and invited members can view it.
                </p>
              </>
            ) : (
              <>
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                  Request Access
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  You need to request access to join this classroom. The owner will review your request.
                </p>
                <Button
                  onClick={() => alert(`Request sent to join ${classroom.name}`)}
                >
                  Request to Join
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  const tabs = [
    {
      id: 'members',
      label: 'Members',
      icon: Users,
    },
    {
      id: 'materials',
      label: 'Materials',
      icon: FileText,
    },
    {
      id: 'discussions',
      label: 'Discussions',
      icon: MessageSquare,
    },
    {
      id: 'sessions',
      label: 'Sessions',
      icon: Calendar,
    },
    {
      id: 'activity',
      label: 'Activity',
      icon: Activity,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <Button
          variant="ghost"
          leftIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigate('/classrooms')}
        >
          Back to Classrooms
        </Button>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="default">{classroom.module}</Badge>
                {classroom.privacy === 'private' ? (
                  <Badge variant="default">Private</Badge>
                ) : (
                  <Badge variant="info">Shared</Badge>
                )}
                <span className="text-sm text-gray-500 ml-2">
                  {classroom.memberCount} members
                </span>
              </div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display mb-2">
                {classroom.name}
              </h1>
              <p className="text-gray-600 dark:text-gray-300 max-w-2xl">
                {classroom.description}
              </p>
            </div>

            {isOwner && (
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  leftIcon={<UserPlus className="h-4 w-4" />}
                  onClick={() => setIsInviteModalOpen(true)}
                >
                  Invite
                </Button>
                <Button
                  variant="secondary"
                  leftIcon={<Settings className="h-4 w-4" />}
                >
                  Settings
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        <nav className="flex space-x-8 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors
                  ${activeTab === tab.id ? 'border-primary-500 text-primary-600 dark:text-primary-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'}
                `}
              >
                <Icon
                  className={`mr-2 h-4 w-4 ${activeTab === tab.id ? 'text-primary-500' : 'text-gray-400 group-hover:text-gray-500'}`}
                />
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
          initial={{
            opacity: 0,
            y: 10,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          exit={{
            opacity: 0,
            y: -10,
          }}
          transition={{
            duration: 0.2,
          }}
        >
          {activeTab === 'members' && (
            <div className="space-y-6">
              {isOwner && classroom.privacy === 'shared' && (
                <JoinRequestsPanel
                  requests={classroom.joinRequests}
                  onApprove={() => {}}
                  onReject={() => {}}
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {classroom.members.map((member) => (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={member.userName} src={member.userAvatar} />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {member.userName}
                        </p>
                        <p className="text-xs text-gray-500 capitalize">
                          {member.role}
                        </p>
                      </div>
                    </div>
                    {isOwner && member.role !== 'owner' && (
                      <button className="text-gray-400 hover:text-red-500 transition-colors">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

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
                {classroomMaterials.map((material) => (
                  <MaterialCard
                    key={material.id}
                    material={material}
                    viewMode="grid"
                  />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'discussions' && (
            <div className="text-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
              <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                No discussions yet
              </h3>
              <p className="text-gray-500 mt-1 mb-4">
                Start a conversation with your classmates.
              </p>
              <Button size="sm">New Discussion</Button>
            </div>
          )}

          {activeTab === 'sessions' && (
            <div className="text-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
              <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                No upcoming sessions
              </h3>
              <p className="text-gray-500 mt-1 mb-4">
                Schedule a peer learning session for this classroom.
              </p>
              <Button size="sm">Schedule Session</Button>
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="text-center py-16 text-gray-500">
              Activity log coming soon...
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <InviteMembersModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        classroomId={classroom.id}
      />
    </div>
  )
}
