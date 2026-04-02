import React from 'react'
import { motion } from 'framer-motion'
import { Calendar, Clock, Users, DollarSign, Edit2, Bell, Trash2, Video } from 'lucide-react'
import { Badge } from '../ui/Badge'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'

export function SessionCard({ session, onBook, isEnrolled, onEdit, onReminder, onCancel }) {
  const isFull = session.enrolledStudents.length >= session.maxStudents
  
  return (
    <motion.div
      whileHover={{
        y: -5,
      }}
      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 flex flex-col h-full"
    >
      <div className="flex justify-between items-start mb-4">
        <Badge
          variant="default"
          className="bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-300"
        >
          {session.module}
        </Badge>
        <span className="text-sm font-semibold text-gray-900 dark:text-white">
          {session.price === 0 ? 'Free' : `LKR ${session.price}`}
        </span>
      </div>

      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-1">
        {session.title}
      </h3>

      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 line-clamp-2 flex-1">
        {session.description}
      </p>

      <div className="space-y-2 mb-4 text-sm text-gray-600 dark:text-gray-300">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <span>{new Date(session.date).toLocaleDateString()}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-gray-400" />
          <span>{session.time}</span>
        </div>
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-gray-400" />
          <span>
            {session.enrolledStudents.length} / {session.maxStudents} enrolled
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Avatar
            name={session.tutorName}
            src={session.tutorAvatar}
            size="sm"
          />
          <span className="text-xs font-medium text-gray-900 dark:text-white">
            {session.tutorName}
          </span>
        </div>

        {isEnrolled ? (
          <Button size="sm" variant="success" disabled>
            Enrolled
          </Button>
        ) : (
          <Button size="sm" onClick={onBook} disabled={isFull}>
            {isFull ? 'Full' : 'Book Now'}
          </Button>
        )}
      </div>

      <div className="pt-3 mt-3 border-t border-gray-100 dark:border-gray-700">
        {session.meetingLink ? (
          <button
            onClick={() => window.open(session.meetingLink, '_blank')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <Video className="h-4 w-4" />
            Join Meeting
          </button>
        ) : (
          <p className="text-xs text-gray-400">No meeting link added</p>
        )}
      </div>

      {(onEdit || onReminder || onCancel) && (
        <div className="flex items-center gap-2 pt-3 border-t border-gray-100 dark:border-gray-700 mt-3">
          {onEdit && (
            <button
              onClick={onEdit}
              className="flex items-center gap-1 p-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
            >
              <Edit2 className="h-4 w-4" />
              <span className="text-xs">Edit</span>
            </button>
          )}
          {onReminder && (
            <button
              onClick={onReminder}
              className="flex items-center gap-1 p-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
            >
              <Bell className="h-4 w-4" />
              <span className="text-xs">Remind</span>
            </button>
          )}
          {onCancel && (
            <button
              onClick={onCancel}
              className="flex items-center gap-1 p-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              <span className="text-xs">Cancel</span>
            </button>
          )}
        </div>
      )}
    </motion.div>
  )
}
