import { motion } from 'framer-motion'
import { ArrowRight, Lock, Unlock, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '../ui/Badge'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { showToast } from '../ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { addNotification } from '../../utils/notificationHelper'

function readMap(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeMap(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore storage errors
  }
}

function getOwnerName(classroom) {
  return classroom?.ownerName || classroom?.owner || 'Unknown Owner'
}

function getOwnerId(classroom) {
  return classroom?.ownerId || null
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

  const user = currentUser || { id: '', fullName: '', name: '' }
  const privacy = normalizePrivacy(classroom)
  const ownerName = getOwnerName(classroom)
  const ownerId = getOwnerId(classroom)

  const storedMembers = getClassroomMembers(classroom.id, Array.isArray(classroom.members) ? classroom.members : [])
  const memberCount =
    storedMembers.length > 0
      ? storedMembers.length
      : typeof classroom.memberCount === 'number'
        ? classroom.memberCount
        : typeof classroom.members === 'number'
          ? classroom.members
          : 1

  const isOwner = !!(ownerId && user?.id && ownerId === user.id) ||
    ownerName.toLowerCase() === (user.fullName || user.name || '').toLowerCase()

  const isMember = isOwner || storedMembers.some((member) => member?.userId === user?.id)

  const requestsMap = readMap('classroomJoinRequestsByClassroom')
  const pendingRequests = Array.isArray(requestsMap[classroom.id]) ? requestsMap[classroom.id] : []
  const alreadyRequested = pendingRequests.some((request) => request?.userId === user?.id)

  const handleJoinRequest = () => {
    if (!user?.id) {
      showToast('Please login to request access.', 'error')
      return
    }

    const nextMap = readMap('classroomJoinRequestsByClassroom')
    const existing = Array.isArray(nextMap[classroom.id]) ? nextMap[classroom.id] : []

    if (existing.some((request) => request?.userId === user.id)) {
      showToast('Join request sent! Waiting for owner approval.', 'info')
      return
    }

    const request = {
      id: `jr_${Date.now()}`,
      userId: user.id,
      userName: user.fullName || user.name || 'Unknown User',
      userRole: user.role || 'student',
      requestedAt: new Date().toISOString(),
      requestedDate: new Date().toLocaleDateString('en-GB'),
    }

    nextMap[classroom.id] = [request, ...existing]
    writeMap('classroomJoinRequestsByClassroom', nextMap)

    const ownerTargetId = (() => {
      if (ownerId) return ownerId
      try {
        const users = JSON.parse(localStorage.getItem('registeredUsers') || '[]')
        const list = Array.isArray(users) ? users : []
        const owner = list.find((item) => (item?.fullName || item?.name || '').toLowerCase() === ownerName.toLowerCase())
        return owner?.id || null
      } catch {
        return null
      }
    })()
    if (ownerTargetId) {
      addNotification(
        ownerTargetId,
        'New Join Request',
        `${request.userName} wants to join your classroom '${classroom.name}'`,
        'join_request',
        `/classrooms/${classroom.id}`,
      )
    }

    showToast('Join request sent! Waiting for owner approval.', 'success')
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

      <div className="mt-4">
        {isOwner || isMember ? (
          <Button className="w-full" onClick={() => navigate(`/classrooms/${classroom.id}`)} rightIcon={<ArrowRight className="h-4 w-4" />}>
            Enter Classroom
          </Button>
        ) : (
          <Button className="w-full" variant="secondary" onClick={handleJoinRequest} disabled={alreadyRequested}>
            {alreadyRequested ? 'Request Sent' : privacy === 'private' ? 'Request Access' : 'Request to Join'}
          </Button>
        )}
      </div>
    </motion.div>
  )
}

