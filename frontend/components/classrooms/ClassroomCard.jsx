import { motion } from 'framer-motion'
import { ArrowRight, Crown, Lock, Unlock, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '../ui/Badge'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { showToast } from '../ui/Toast'
import { useAuth } from '../../context/AuthContext'
import {
  createJoinRequest,
  respondToInvitation,
} from '../../utils/classroomCollaboration'

function readArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readMap(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function getOwnerName(classroom) {
  return classroom?.ownerName || classroom?.owner || 'Unknown Owner'
}

function normalizePrivacy(classroom) {
  return (classroom?.privacy || 'shared').toString().toLowerCase() === 'private' ? 'private' : 'shared'
}

function getTags(classroom) {
  return Array.isArray(classroom?.tags) ? classroom.tags : []
}

function getClassroomMembers(classroomId, fallbackMembers) {
  const map = readMap('classroomMembersByClassroom')
  const fromStore = Array.isArray(map[classroomId]) ? map[classroomId] : null
  if (fromStore) return fromStore
  if (Array.isArray(fallbackMembers)) return fallbackMembers
  return []
}

export function ClassroomCard({ classroom, onActionComplete }) {
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  if (!classroom) return null

  const currentUserId = currentUser?.id?.toString()
  const privacy = normalizePrivacy(classroom)
  const ownerName = getOwnerName(classroom)

  const storedMembers = getClassroomMembers(classroom.id, Array.isArray(classroom.members) ? classroom.members : [])
  const memberCount =
    storedMembers.length > 0
      ? storedMembers.length
      : typeof classroom.memberCount === 'number'
        ? classroom.memberCount
        : typeof classroom.members === 'number'
          ? classroom.members
          : 1

  const isOwner = classroom.ownerId === currentUserId ||
    ownerName === currentUser?.fullName

  const isMember = (() => {
    try {
      const joined = JSON.parse(localStorage.getItem('joinedClassrooms') || '[]')
      const joinedList = Array.isArray(joined) ? joined : []
      return isOwner || joinedList.some((j) => (
        j?.classroomId?.toString() === classroom.id?.toString() &&
        j?.userId?.toString() === currentUserId
      ))
    } catch {
      return isOwner
    }
  })()

  const pendingInvitation = (() => {
    try {
      const invites = JSON.parse(localStorage.getItem('classroomInvitations') || '[]')
      const list = Array.isArray(invites) ? invites : []
      return list.find((inv) => (
        inv?.classroomId?.toString() === classroom.id?.toString() &&
        inv?.invitedUserId?.toString() === currentUserId &&
        inv?.status === 'pending'
      ))
    } catch {
      return null
    }
  })()

  const alreadyRequested = (() => {
    try {
      const requests = JSON.parse(localStorage.getItem('classroomJoinRequests') || '[]')
      const list = Array.isArray(requests) ? requests : []
      return list.some((request) => (
        request?.classroomId?.toString() === classroom.id?.toString() &&
        request?.requestedByUserId?.toString() === currentUserId &&
        request?.status === 'pending'
      ))
    } catch {
      return false
    }
  })()

  const handleJoinRequest = () => {
    if (!currentUser?.id) {
      showToast('Please login to request access.', 'error')
      return
    }

    const result = createJoinRequest({ classroom, user: currentUser })
    if (!result.ok && result.reason === 'already-pending') {
      showToast('Join request sent! Waiting for owner approval.', 'info')
      return
    }

    if (!result.ok) {
      showToast('Unable to send join request right now.', 'error')
      return
    }

    showToast('Join request sent! Waiting for owner approval.', 'success')
    if (typeof onActionComplete === 'function') onActionComplete()
  }

  const handleInvitationResponse = (decision) => {
    if (!pendingInvitation) return

    const result = respondToInvitation({
      classroom,
      user: currentUser,
      decision,
      invitationId: pendingInvitation.id,
    })

    if (!result.ok) {
      showToast('Unable to update invitation response.', 'error')
      return
    }

    if (decision === 'accept') {
      showToast(`You joined ${pendingInvitation.classroomName}! Added to your calendar.`, 'success')
    } else {
      showToast('Invitation declined.', 'info')
    }

    if (typeof onActionComplete === 'function') onActionComplete()
  }

  const tags = getTags(classroom)

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 flex flex-col h-full"
    >
      <div className="flex justify-between items-start gap-2 mb-3">
        <Badge variant="secondary" className="max-w-[70%] truncate">{classroom.module || 'Unknown Module'}</Badge>
        {privacy === 'private' ? (
          <Badge variant="warning" className="inline-flex items-center gap-1"><Lock className="h-3 w-3" />Private</Badge>
        ) : (
          <Badge variant="info" className="inline-flex items-center gap-1"><Unlock className="h-3 w-3" />Shared</Badge>
        )}
      </div>

      <h3 className="text-lg font-bold text-gray-900 dark:text-white line-clamp-1 font-display">{classroom.name || 'Untitled Classroom'}</h3>
      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2 flex-1">{classroom.description || 'No description provided.'}</p>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {tags.map((tag, idx) => (
            <span key={`${tag}-${idx}`} className="px-2 py-1 rounded-full text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
              #{(tag || '').replace(/^#+/, '')}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar name={ownerName} size="sm" />
          <span className="text-sm font-medium text-gray-900 dark:text-white truncate">{ownerName}</span>
        </div>
        <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
          <Users className="h-4 w-4" />
          {memberCount}
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {isOwner ? (
          <>
            <Badge variant="warning" className="inline-flex items-center gap-1"><Crown className="h-3 w-3" />Owner</Badge>
            <Button className="w-full" onClick={() => navigate(`/classrooms/${classroom.id}`)} rightIcon={<ArrowRight className="h-4 w-4" />}>
              Enter Classroom
            </Button>
          </>
        ) : isMember ? (
          <>
            <Badge variant="success">Member</Badge>
            <Button className="w-full" onClick={() => navigate(`/classrooms/${classroom.id}`)} rightIcon={<ArrowRight className="h-4 w-4" />}>
              Enter Classroom
            </Button>
          </>
        ) : pendingInvitation ? (
          <>
            <Badge variant="warning">Invited</Badge>
            <div className="grid grid-cols-2 gap-2">
              <Button className="w-full bg-emerald-600 hover:bg-emerald-700" onClick={() => handleInvitationResponse('accept')}>
                Accept
              </Button>
              <Button className="w-full border border-red-300 text-red-600 hover:bg-red-50 dark:border-red-700 dark:text-red-300" variant="secondary" onClick={() => handleInvitationResponse('reject')}>
                Decline
              </Button>
            </div>
          </>
        ) : privacy === 'shared' ? (
          <Button className="w-full" variant="secondary" onClick={handleJoinRequest} disabled={alreadyRequested}>
            {alreadyRequested ? 'Request Sent' : 'Request to Join'}
          </Button>
        ) : (
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
            <Lock className="h-4 w-4" />
            This classroom is private
          </div>
        )}
      </div>
    </motion.div>
  )
}
