import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { showToast } from '../../components/ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { NotificationSettings } from '../../components/profile/NotificationSettings'
import { useState } from 'react'
import { getReports } from '../../utils/contentWorkflow'

function readList(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function updateUserInStorage(updatedUser) {
  localStorage.setItem('currentUser', JSON.stringify(updatedUser))
  const users = readList('registeredUsers')
  const nextUsers = users.map((user) => (user.id?.toString() === updatedUser.id?.toString() ? { ...user, ...updatedUser } : user))
  localStorage.setItem('registeredUsers', JSON.stringify(nextUsers))
}

export function AdminProfile() {
  const { currentUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [fullName, setFullName] = useState(currentUser?.fullName || currentUser?.name || '')

  const materialsModerated = readList('uploadedMaterials').filter((m) => ['Verified', 'Rejected', 'Under Review', 'Flagged'].includes(m.status)).length
  const reportsResolved = getReports().filter((report) => (report.status || '').toLowerCase() === 'resolved').length
  const usersManaged = readList('registeredUsers').length

  const saveProfile = () => {
    const trimmed = fullName.trim()
    if (trimmed.length < 3) {
      showToast('Full name must be at least 3 characters.', 'error')
      return
    }
    const updated = {
      ...currentUser,
      fullName: trimmed,
      name: trimmed,
    }
    updateUserInStorage(updated)
    showToast('Profile updated successfully!', 'success')
    setIsEditing(false)
    window.location.reload()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={currentUser?.fullName || currentUser?.name || 'Admin'} size="lg" />
            <div>
              {isEditing ? (
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
                />
              ) : (
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{currentUser?.fullName || currentUser?.name}</h1>
              )}
              <p className="text-sm text-gray-500 dark:text-gray-400">{currentUser?.email}</p>
              <Badge variant="warning" className="mt-2">Admin</Badge>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">Platform Administrator</p>
            </div>
          </div>
          {isEditing ? (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setIsEditing(false)}>Cancel</Button>
              <Button onClick={saveProfile}>Save</Button>
            </div>
          ) : (
            <Button onClick={() => setIsEditing(true)}>Edit Profile</Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <StatCard label="Materials Moderated" value={materialsModerated} />
        <StatCard label="Reports Resolved" value={reportsResolved} />
        <StatCard label="Users Managed" value={usersManaged} />
      </div>

      <NotificationSettings userId={currentUser?.id} />
    </div>
  )
}

function StatCard({ label, value }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="text-xl font-bold text-gray-900 dark:text-white mt-2">{value}</p>
    </div>
  )
}
