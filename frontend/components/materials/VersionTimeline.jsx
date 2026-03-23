import React from 'react'
import { motion } from 'framer-motion'
import { GitBranch, Download, Clock, User } from 'lucide-react'
import { Button } from '../ui/Button'

export function VersionTimeline({
  versions,
  currentVersion,
  materialId,
}) {
  return (
    <div className="relative pl-4 border-l-2 border-gray-200 dark:border-gray-700 space-y-8">
      {versions.map((version, index) => (
        <motion.div
          key={version.id}
          initial={{
            opacity: 0,
            x: -20,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          transition={{
            delay: index * 0.1,
          }}
          className="relative"
        >
          {/* Timeline Dot */}
          <div
            className={`absolute -left-[21px] top-1 h-4 w-4 rounded-full border-2 ${version.version === currentVersion ? 'bg-primary-600 border-primary-600' : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600'}`}
          />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-900 dark:text-white">
                  Version {version.version}.0
                </span>
                {version.version === currentVersion && (
                  <span className="px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 text-xs font-medium">
                    Current
                  </span>
                )}
              </div>
              <span className="text-xs text-gray-500">
                {new Date(version.uploadedAt).toLocaleDateString()}
              </span>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 text-sm">
              <p className="text-gray-600 dark:text-gray-300 mb-2">
                {version.changelog}
              </p>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <div className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  <span>{version.uploadedBy.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>
                    {new Date(version.uploadedAt).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="secondary" size="sm" className="h-8 text-xs">
                <Download className="h-3 w-3 mr-1" />
                Download ({version.fileSize})
              </Button>
              {version.version !== currentVersion && (
                <Button variant="ghost" size="sm" className="h-8 text-xs">
                  Compare
                </Button>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
