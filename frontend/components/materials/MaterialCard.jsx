import React from 'react'
import { motion } from 'framer-motion'
import {
  FileText,
  BookOpen,
  Video,
  AlignLeft,
  Download,
  MoreVertical,
  Star,
  AlertTriangle,
} from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { useNavigate } from 'react-router-dom'

export function MaterialCard({ material, viewMode = 'grid' }) {
  const navigate = useNavigate()
  const icons = {
    notes: FileText,
    'past-papers': BookOpen,
    recordings: Video,
    summaries: AlignLeft,
  }

  // Content type colors
  const contentTypeColors = {
    notes: { bg: 'bg-blue-50 dark:bg-blue-900/20', icon: 'text-blue-600 dark:text-blue-400', badge: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300' },
    'past-papers': { bg: 'bg-purple-50 dark:bg-purple-900/20', icon: 'text-purple-600 dark:text-purple-400', badge: 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300' },
    recordings: { bg: 'bg-red-50 dark:bg-red-900/20', icon: 'text-red-600 dark:text-red-400', badge: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300' },
    summaries: { bg: 'bg-green-50 dark:bg-green-900/20', icon: 'text-green-600 dark:text-green-400', badge: 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300' },
  }

  // Status border colors
  const statusBorderColors = {
    'pending': 'border-l-4 border-amber-400',
    'verified': 'border-l-4 border-emerald-400',
    'rejected': 'border-l-4 border-red-400',
    'flagged': 'border-l-4 border-orange-400',
    'under-review': 'border-l-4 border-blue-400',
    'Pending': 'border-l-4 border-amber-400',
    'Pending Verification': 'border-l-4 border-amber-400',
    'Verified': 'border-l-4 border-emerald-400',
    'Rejected': 'border-l-4 border-red-400',
    'Under Review': 'border-l-4 border-blue-400',
  }

  const Icon = icons[material.contentType]
  const colors = contentTypeColors[material.contentType] || contentTypeColors.notes
  const borderColor = statusBorderColors[material.status] || 'border-l-4 border-gray-300'
  
  const handleCardClick = () => {
    navigate(`/library/${material.id}`)
  }
  if (viewMode === 'list') {
    return (
      <motion.div
        layout
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        whileHover={{
          y: -2,
          boxShadow:
            '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        }}
        className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 ${borderColor} p-4 flex items-center gap-4 cursor-pointer relative overflow-hidden group`}
        onClick={handleCardClick}
      >
        {material.isFlagged && (
          <div className="absolute top-0 right-0 p-2 bg-orange-100 dark:bg-orange-900/30 rounded-bl-xl z-10">
            <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
          </div>
        )}

        <div className={`h-12 w-12 rounded-lg ${colors.bg} flex items-center justify-center flex-shrink-0 ${colors.icon}`}>
          <Icon className="h-6 w-6" />
        </div>

        <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="md:col-span-2">
            <h3 className="font-semibold text-gray-900 dark:text-white truncate">
              {material.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
              {material.module} • {material.year}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <StatusBadge status={material.status} />
          </div>

          <div className="flex items-center justify-end gap-4 text-sm text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 text-yellow-400 fill-current" />
              <span>{material.rating}</span>
            </div>
            <div className="flex items-center gap-1">
              <Download className="h-4 w-4" />
              <span>{material.downloadCount}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </motion.div>
    )
  }
  return (
    <motion.div
      layout
      initial={{
        opacity: 0,
        scale: 0.95,
      }}
      animate={{
        opacity: 1,
        scale: 1,
      }}
      whileHover={{
        y: -5,
        boxShadow:
          '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
      }}
      className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 ${borderColor} p-5 flex flex-col h-full cursor-pointer relative overflow-hidden group`}
      onClick={handleCardClick}
    >
      {material.isFlagged && (
        <div className="absolute inset-0 bg-orange-50/50 dark:bg-orange-900/10 z-0 pointer-events-none" />
      )}

      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={`flex items-center gap-2 px-3 py-1 rounded-lg ${colors.badge}`}>
          <div className={`h-4 w-4 rounded flex items-center justify-center ${colors.bg}`}>
            <Icon className={`h-3 w-3 ${colors.icon}`} />
          </div>
          <span className="text-xs font-semibold capitalize">
            {material.contentType === 'past-papers' ? 'Past Papers' : 
             material.contentType === 'notes' ? 'Notes' : 
             material.contentType === 'recordings' ? 'Recordings' : 
             'Summaries'}
          </span>
        </div>
        <div className="flex gap-2">
          {material.isFlagged && (
            <span className="p-1 rounded bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400">
              <AlertTriangle className="h-4 w-4" />
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mb-4 flex-1 relative z-10">
        <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-1 line-clamp-2">
          {material.title}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
          {material.module}
        </p>
        <div className="flex flex-wrap gap-2 mb-3">
          <StatusBadge status={material.status} />
          <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-xs text-gray-600 dark:text-gray-300">
            {material.year}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700 relative z-10">
        <div className="flex items-center gap-2">
          <Avatar
            name={material.uploadedBy?.name || 'Unknown'}
            src={material.uploadedBy?.avatar}
            size="sm"
          />
          <div className="flex flex-col">
            <span className="text-xs font-medium text-gray-900 dark:text-white">
              {material.uploadedBy?.name || 'Unknown'}
            </span>
            <span className="text-[10px] text-gray-500">
              {new Date(material.uploadedAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-yellow-400 fill-current" />
            <span>{material.rating}</span>
          </div>
          <div className="flex items-center gap-1">
            <Download className="h-3.5 w-3.5" />
            <span>{material.downloadCount}</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
