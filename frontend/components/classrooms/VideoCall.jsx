import React from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

export function VideoCall({ session, userName, onClose }) {
  const meetingLink = session?.meetingLink || `https://meet.jit.si/stepup-${session?.id || Date.now().toString()}`

  return (
    <Modal isOpen={!!session} onClose={onClose} title="Video Call" size="md">
      <div className="space-y-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {userName || 'Participant'} is ready to join: <span className="font-semibold text-gray-900 dark:text-white">{session?.title || 'Session'}</span>
        </p>
        <Button onClick={() => window.open(meetingLink, '_blank', 'noopener,noreferrer')}>
          Join Video Call
        </Button>
      </div>
    </Modal>
  )
}
