import React from 'react'
import { motion } from 'framer-motion'
import { Users, Lock, Unlock, ArrowRight } from 'lucide-react'
import { Badge } from '../ui/Badge'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function ClassroomCard({ classroom }) {
  const navigate = useNavigate()
  const { user, currentUser } = useAuth()

  // Safely get the current logged-in user — works with both 'user' and 'currentUser'
  const loggedInUser = user || currentUser || {}

  // Safely get members — could be an array, a number, or undefined
  const membersArray = Array.isArray(classroom?.members)
    ? classroom.members
    : []

  // Check if current user is a member
  const isMember = membersArray.some(
    (m) =>
      m?.userId === loggedInUser?.id ||
      m?.userName === loggedInUser?.fullName ||
      m?.userName === loggedInUser?.name
  )

  // Check if current user is the owner
  // Handle both 'ownerId' (mock) and 'owner'/'ownerName' (created classrooms)
  const ownerName = (
    classroom?.ownerName ||
    classroom?.owner ||
    ''
  ).toLowerCase().trim()

  const currentUserName = (
    loggedInUser?.fullName ||
    loggedInUser?.name ||
    ''
  ).toLowerCase().trim()

  const isOwner =
    classroom?.ownerId === loggedInUser?.id ||
    (ownerName && currentUserName && ownerName === currentUserName)

  // Safe tags — could be array of strings with or without #
  const safeTags = Array.isArray(classroom?.tags) ? classroom.tags : []

  // Safe member count — could be number or array length
  const memberCount = typeof classroom?.memberCount === 'number'
    ? classroom.memberCount
    : typeof classroom?.members === 'number'
    ? classroom.members
    : membersArray.length || 1

  // Safe owner name for display
  const safeOwnerName = (
    classroom?.ownerName ||
    classroom?.owner ||
    'Unknown'
  )

  const handleEnter = () => {
    navigate(`/classrooms/${classroom.id}`)
  }

  const handleRequestJoin = () => {
    alert(`Request sent to join "${classroom.name}"`)
  }

  if (!classroom) return null

  return (
    <motion.div
      whileHover={{
        y: -5,
        boxShadow:
          '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      }}
      className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 flex flex-col h-full relative overflow-hidden ${
        !classroom.isActive ? 'opacity-75' : ''
      }`}
    >
      {/* Top Row — Module + Privacy Badge */}
      <div className="flex justify-between items-start mb-4">
        <Badge
          variant="default"
          className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
        >
          {classroom.module || 'No Module'}
        </Badge>

        {(classroom.privacy || '').toLowerCase() === 'private' ? (
          <Badge
            variant="default"
            className="bg-gray-100 dark:bg-gray-700 text-gray-500"
          >
            <Lock className="h-3 w-3 mr-1" /> Private
          </Badge>
        ) : (
          <Badge
            variant="info"
            className="bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-300"
          >
            <Unlock className="h-3 w-3 mr-1" /> Shared
          </Badge>
        )}
      </div>

      {/* Classroom Name */}
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-1 font-display">
        {classroom.name || 'Untitled Classroom'}
      </h3>

      {/* Description */}
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 line-clamp-2 flex-1">
        {classroom.description || 'No description provided.'}
      </p>

      {/* Tags */}
      {safeTags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {safeTags.map((tag, i) => (
            <span
              key={`${tag}-${i}`}
              className="text-xs px-2 py-1 rounded-md bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 border border-gray-100 dark:border-gray-700"
            >
              #{(tag || '').replace(/^#+/, '')}
            </span>
          ))}
        </div>
      )}

      {/* Owner + Member Count */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Avatar name={safeOwnerName} size="sm" />
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">Owner</span>
            <span className="text-xs font-medium text-gray-900 dark:text-white truncate max-w-[80px]">
              {safeOwnerName.split(' ')[0]}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
          <Users className="h-4 w-4" />
          <span>{memberCount}</span>
        </div>
      </div>

      {/* Action Button */}
      <div className="mt-4">
        {isMember || isOwner ? (
          <Button
            className="w-full"
            onClick={handleEnter}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Enter Classroom
          </Button>
        ) : (classroom.privacy || '').toLowerCase() === 'shared' ? (
          <Button
            variant="secondary"
            className="w-full"
            onClick={handleRequestJoin}
          >
            Request to Join
          </Button>
        ) : (
          <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-700">
            <Lock className="h-4 w-4 mx-auto mb-2 text-gray-400" />
            <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
              This classroom is private
            </p>
          </div>
        )}
      </div>
    </motion.div>
  )
}