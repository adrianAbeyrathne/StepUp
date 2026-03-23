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
  const { currentUser } = useAuth()
  const isMember = classroom.members.some((m) => m.userId === currentUser.id)
  const isOwner = classroom.ownerId === currentUser.id
  const handleEnter = () => {
    navigate(`/classrooms/${classroom.id}`)
  }
  const handleRequestJoin = () => {
    alert(`Request sent to join ${classroom.name}`)
  }
  return (
    <motion.div
      whileHover={{
        y: -5,
        boxShadow:
          '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      }}
      className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 flex flex-col h-full relative overflow-hidden ${!classroom.isActive ? 'opacity-75' : ''}`}
    >
      <div className="flex justify-between items-start mb-4">
        <Badge
          variant="default"
          className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
        >
          {classroom.module}
        </Badge>
        {classroom.privacy === 'private' ? (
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

      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-1 font-display">
        {classroom.name}
      </h3>

      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 line-clamp-2 flex-1">
        {classroom.description}
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {classroom.tags.map((tag) => (
          <span
            key={tag}
            className="text-xs px-2 py-1 rounded-md bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 border border-gray-100 dark:border-gray-700"
          >
            #{tag}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Avatar name={classroom.ownerName} size="sm" />
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">Owner</span>
            <span className="text-xs font-medium text-gray-900 dark:text-white truncate max-w-[80px]">
              {classroom.ownerName.split(' ')[0]}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
          <Users className="h-4 w-4" />
          <span>{classroom.memberCount}</span>
        </div>
      </div>

      <div className="mt-4">
        {isMember || isOwner ? (
          <Button
            className="w-full"
            onClick={handleEnter}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Enter Classroom
          </Button>
        ) : classroom.privacy === 'shared' ? (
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
