import { motion } from 'framer-motion'
import { Download, User, Calendar } from 'lucide-react'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'

export function VersionTimeline({ versions = [], currentVersion = 1, onDownloadVersion }) {
  const sorted = [...versions].sort((a, b) => (b.versionNumber || 0) - (a.versionNumber || 0))

  return (
    <div className="relative border-l-2 border-gray-200 dark:border-gray-700 pl-5 space-y-4">
      {sorted.map((version, index) => {
        const versionNumber = version.versionNumber || index + 1
        const isCurrent = Number(versionNumber) === Number(currentVersion)

        return (
          <motion.div
            key={`${versionNumber}-${version.fileName || index}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className="relative"
          >
            <span
              className={`absolute -left-[29px] top-5 h-3.5 w-3.5 rounded-full border-2 ${
                isCurrent ? 'bg-primary-600 border-primary-600' : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600'
              }`}
            />

            <div
              className={`rounded-lg border p-4 ${
                isCurrent
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">v{versionNumber}</Badge>
                  {isCurrent && <Badge variant="primary">Current</Badge>}
                </div>
                <Button size="sm" variant="secondary" onClick={() => onDownloadVersion?.(version)}>
                  <Download className="h-4 w-4 mr-1" />
                  Download
                </Button>
              </div>

              <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  {version.uploadDate || '-'}
                </p>
                <p className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  {version.uploadedBy || 'Unknown User'}
                </p>
                <p className="text-gray-700 dark:text-gray-300">
                  {version.changelog || 'Initial upload'}
                </p>
              </div>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
