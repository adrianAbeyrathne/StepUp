import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { showToast } from '../../components/ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { NotificationSettings } from '../../components/profile/NotificationSettings'
import { getUserDisplayName } from '../../utils/contentWorkflow'

const PROGRAMMES = [
  'BSc (Hons) in Information Technology',
  'BSc in Computer Science',
  'BSc in Software Engineering',
  'BSc in Networking & Cybersecurity',
  'HND in Information Technology',
]

const YEARS = ['Year 1', 'Year 2', 'Year 3']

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

export function StudentProfile() {
  const { currentUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [fullName, setFullName] = useState(currentUser?.fullName || currentUser?.name || '')
  const [programme, setProgramme] = useState(currentUser?.programme || PROGRAMMES[0])
  const [year, setYear] = useState(currentUser?.studyYear || currentUser?.year || YEARS[0])

  const uploadedCount = useMemo(() => {
    const uploaded = readList('uploadedMaterials')
    const me = (currentUser?.fullName || currentUser?.name || '').toLowerCase()
    return uploaded.filter((material) => getUserDisplayName(material?.uploadedBy).toLowerCase() === me).length
  }, [currentUser?.fullName, currentUser?.name])

  const createdClassroomsCount = useMemo(() => {
    const classes = readList('createdClassrooms')
    return classes.filter((c) => c.ownerId?.toString() === currentUser?.id?.toString()).length
  }, [currentUser?.id])

  const sessionsBookedCount = useMemo(() => {
    const sessions = readList('tutorSessions')
    return sessions.filter((s) => Array.isArray(s.enrolledStudents) && s.enrolledStudents.some((id) => id?.toString() === currentUser?.id?.toString())).length
  }, [currentUser?.id])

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
      programme,
      studyYear: year,
      year,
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
            <Avatar name={currentUser?.fullName || currentUser?.name || 'Student'} size="lg" />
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
              <Badge variant="info" className="mt-2">Student</Badge>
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
        <ProfileRow label="University" value="University of Vocational Technology (UNIVOTEC)" />
        <ProfileRow label="Faculty" value="Faculty of Information Technology" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Programme</p>
            {isEditing ? (
              <select
                value={programme}
                onChange={(e) => setProgramme(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
              >
                {PROGRAMMES.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            ) : (
              <p className="font-medium text-gray-900 dark:text-white mt-1">{programme}</p>
            )}
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Year of Study</p>
            {isEditing ? (
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
              >
                {YEARS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            ) : (
              <p className="font-medium text-gray-900 dark:text-white mt-1">{year}</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <StatCard label="Materials Uploaded" value={uploadedCount} />
        <StatCard label="Classrooms Created" value={createdClassroomsCount} />
        <StatCard label="Sessions Booked" value={sessionsBookedCount} />
      </div>

      <NotificationSettings userId={currentUser?.id} />
    </div>
  )
}

function ProfileRow({ label, value }) {
  return (
    <div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="font-medium text-gray-900 dark:text-white mt-1">{value}</p>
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
