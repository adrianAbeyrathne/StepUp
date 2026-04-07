import { useMemo, useState } from 'react'
import { Star } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { showToast } from '../../components/ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { NotificationSettings } from '../../components/profile/NotificationSettings'
import { mockReviews } from '../../data/mockData'

const MODULES = ['IT1001', 'IT1002', 'IT1003', 'IT1004', 'IT2001', 'IT2002', 'IT2003', 'IT2004', 'IT3001', 'IT3002', 'IT3003', 'IT3004']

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

export function TutorProfile() {
  const { currentUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [fullName, setFullName] = useState(currentUser?.fullName || currentUser?.name || '')
  const [bio, setBio] = useState(currentUser?.bio || '')
  const [specializations, setSpecializations] = useState(Array.isArray(currentUser?.specializations) ? currentUser.specializations : ['IT1002'])

  const sessions = readList('tutorSessions').filter((session) => session.tutorId?.toString() === currentUser?.id?.toString())
  const totalSessions = sessions.length
  const totalEarnings = sessions.reduce((sum, session) => sum + Number(session.price || 0), 0)
  const reviews = mockReviews.filter((review) => review.tutorId?.toString() === currentUser?.id?.toString())
  const averageRating = reviews.length ? (reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length) : 0

  const toggleModule = (moduleCode) => {
    setSpecializations((prev) => (prev.includes(moduleCode) ? prev.filter((m) => m !== moduleCode) : [...prev, moduleCode]))
  }

  const saveProfile = () => {
    const trimmed = fullName.trim()
    if (trimmed.length < 3) {
      showToast('Full name must be at least 3 characters.', 'error')
      return
    }
    if ((bio || '').length > 300) {
      showToast('Bio cannot exceed 300 characters.', 'error')
      return
    }
    const updated = {
      ...currentUser,
      fullName: trimmed,
      name: trimmed,
      bio: bio.trim(),
      specializations,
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
            <Avatar name={currentUser?.fullName || currentUser?.name || 'Tutor'} size="lg" />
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
              <Badge variant="success" className="mt-2">Tutor</Badge>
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

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Specialization Modules</p>
          {isEditing ? (
            <div className="flex flex-wrap gap-2 mt-2">
              {MODULES.map((moduleCode) => (
                <button
                  key={moduleCode}
                  onClick={() => toggleModule(moduleCode)}
                  className={`px-3 py-1 rounded-full text-sm border ${
                    specializations.includes(moduleCode)
                      ? 'bg-primary-600 border-primary-600 text-white'
                      : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {moduleCode}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 mt-2">
              {specializations.map((moduleCode) => (
                <span key={moduleCode} className="px-3 py-1 rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 text-sm">
                  {moduleCode}
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Bio</p>
          {isEditing ? (
            <>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value.slice(0, 300))}
                className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm resize-none"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{bio.length}/300</p>
            </>
          ) : (
            <p className="font-medium text-gray-900 dark:text-white mt-1">{bio || 'No bio provided.'}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <StatCard label="Total Sessions" value={totalSessions} />
        <StatCard label="Average Rating" value={averageRating.toFixed(1)} />
        <StatCard label="Total Earnings" value={`Rs. ${totalEarnings.toLocaleString()}`} />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-2">Rating</h2>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`h-5 w-5 ${star <= Math.round(averageRating) ? 'text-amber-500 fill-current' : 'text-gray-300 dark:text-gray-600'}`}
            />
          ))}
          <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">({averageRating.toFixed(1)})</span>
        </div>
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
