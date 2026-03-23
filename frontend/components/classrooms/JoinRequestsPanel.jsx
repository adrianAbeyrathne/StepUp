import React from 'react'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { Check, X } from 'lucide-react'

export function JoinRequestsPanel({ requests, onApprove, onReject }) {
  if (requests.length === 0) {
    return (
      <div className="text-center py-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-dashed border-gray-200 dark:border-gray-700">
        <p className="text-sm text-gray-500">No pending join requests</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
        Pending Requests ({requests.length})
      </h3>
      {requests.map((request) => (
        <div
          key={request.id}
          className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center gap-3">
            <Avatar
              name={request.userName}
              src={request.userAvatar}
              size="sm"
            />
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {request.userName}
              </p>
              <p className="text-xs text-gray-400">
                {new Date(request.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="success"
              className="h-8 w-8 p-0"
              onClick={() => onApprove(request.id)}
            >
              <Check className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="danger"
              className="h-8 w-8 p-0"
              onClick={() => onReject(request.id)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
