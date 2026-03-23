import React, { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { Avatar } from '../ui/Avatar'
import { Search, Check } from 'lucide-react'
import { mockUsers } from '../../data/mockData'

export function InviteMembersModal({ isOpen, onClose, classroomId }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [invitedUsers, setInvitedUsers] = useState([])
  const filteredUsers = mockUsers.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()),
  )
  const handleInvite = (userId) => {
    setInvitedUsers([...invitedUsers, userId])
  }
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Invite Members">
      <div className="space-y-4">
        <Input
          placeholder="Search by username or email..."
          leftIcon={<Search className="h-4 w-4" />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          autoFocus
        />

        <div className="max-h-60 overflow-y-auto space-y-2 mt-4">
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border border-transparent hover:border-gray-100 dark:hover:border-gray-700"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={user.name} src={user.avatar} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {user.name}
                    </p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>
                </div>

                {invitedUsers.includes(user.id) ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-green-600 bg-green-50 dark:bg-green-900/20"
                    disabled
                  >
                    <Check className="h-4 w-4 mr-1" /> Invited
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleInvite(user.id)}
                  >
                    Invite
                  </Button>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">
              {searchQuery ? 'No users found.' : 'Type to search for users.'}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-gray-700">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  )
}
