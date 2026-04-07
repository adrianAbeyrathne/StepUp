import { useMemo } from 'react'
import { Bell, BookOpen, Building2, Plus, Upload } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { MaterialCard } from '../components/materials/MaterialCard'
import { useAuth } from '../context/AuthContext'
import { getCombinedMaterials, getNotificationsForCurrentUser, getUserDisplayName, normalizeStatus } from '../utils/contentWorkflow'

function readCreatedClassrooms() {
  try {
    const parsed = JSON.parse(localStorage.getItem('createdClassrooms') || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function Dashboard() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const firstName = (currentUser?.fullName || currentUser?.name || 'Student').split(' ')[0]

  const uploadedByMe = useMemo(() => {
    const all = getCombinedMaterials({ includeHidden: true, includeRemoved: true })
    const me = (currentUser?.fullName || currentUser?.name || '').toLowerCase()
    return all.filter((material) => getUserDisplayName(material?.uploadedBy).toLowerCase() === me)
  }, [currentUser?.fullName, currentUser?.name])

  const myClassrooms = useMemo(() => {
    const list = readCreatedClassrooms()
    return list.filter((classroom) => {
      const ownerId = classroom.ownerId?.toString()
      const userId = currentUser?.id?.toString()
      const ownerName = (classroom.ownerName || '').toLowerCase()
      const me = (currentUser?.fullName || currentUser?.name || '').toLowerCase()
      return (ownerId && ownerId === userId) || ownerName === me
    })
  }, [currentUser?.id, currentUser?.fullName, currentUser?.name])

  const recentVerifiedInMyModules = useMemo(() => {
    const materials = getCombinedMaterials()
      .filter((material) => normalizeStatus(material.status) === 'Verified')
      .sort((a, b) => new Date(b.createdAt || b.uploadedAt || b.uploadDate || 0) - new Date(a.createdAt || a.uploadedAt || a.uploadDate || 0))

    const myModules = new Set([
      ...uploadedByMe.map((material) => material.module),
      ...myClassrooms.map((classroom) => classroom.module),
    ])
    const filtered = myModules.size > 0 ? materials.filter((material) => myModules.has(material.module)) : materials
    return filtered.slice(0, 4)
  }, [uploadedByMe, myClassrooms])

  const unreadNotifications = useMemo(
    () => getNotificationsForCurrentUser(currentUser).filter((item) => !item.isRead).slice(0, 3),
    [currentUser],
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">Welcome back, {firstName}! 👋</h1>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Button leftIcon={<Upload className="h-4 w-4" />} onClick={() => navigate('/upload')}>Upload Material</Button>
        <Button variant="secondary" leftIcon={<BookOpen className="h-4 w-4" />} onClick={() => navigate('/library')}>Browse Library</Button>
        <Button variant="secondary" leftIcon={<Building2 className="h-4 w-4" />} onClick={() => navigate('/classrooms')}>Create Classroom</Button>
      </section>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">My Uploaded Materials</h2>
          <span className="px-2.5 py-1 rounded-full text-xs bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
            {uploadedByMe.length}
          </span>
        </div>
        {uploadedByMe.length === 0 ? (
          <div className="space-y-3">
            <p className="text-gray-500 dark:text-gray-400">You haven't uploaded any materials yet</p>
            <Button leftIcon={<Upload className="h-4 w-4" />} onClick={() => navigate('/upload')}>Upload Material</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {uploadedByMe.slice(0, 3).map((material) => (
              <div key={material.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                <p className="font-medium text-gray-900 dark:text-white">{material.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{material.module}</p>
              </div>
            ))}
            <button onClick={() => navigate('/library')} className="text-sm text-primary-600 hover:underline">View All</button>
          </div>
        )}
      </section>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">My Classrooms</h2>
          <span className="px-2.5 py-1 rounded-full text-xs bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
            {myClassrooms.length}
          </span>
        </div>
        {myClassrooms.length === 0 ? (
          <div className="space-y-3">
            <p className="text-gray-500 dark:text-gray-400">No classrooms yet</p>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/classrooms')}>Create Classroom</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {myClassrooms.slice(0, 3).map((classroom) => (
              <div key={classroom.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                <p className="font-medium text-gray-900 dark:text-white">{classroom.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{classroom.module}</p>
              </div>
            ))}
            <button onClick={() => navigate('/classrooms')} className="text-sm text-primary-600 hover:underline">View All</button>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Materials In My Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recentVerifiedInMyModules.map((material) => (
            <MaterialCard key={material.id} material={material} />
          ))}
        </div>
      </section>

      <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Notifications Summary</h2>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open-notifications-panel'))}
            className="text-sm text-primary-600 hover:underline"
          >
            View All
          </button>
        </div>
        {unreadNotifications.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">No unread notifications.</p>
        ) : (
          <div className="space-y-2">
            {unreadNotifications.map((notification) => (
              <div key={notification.id} className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-3">
                <p className="text-sm text-gray-900 dark:text-white">{notification.message}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{new Date(notification.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
