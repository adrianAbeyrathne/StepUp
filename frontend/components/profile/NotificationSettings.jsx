import { useMemo, useState } from 'react'
import { showToast } from '../ui/Toast'
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  getUserNotificationPreferences,
  setUserNotificationPreferences,
} from '../../utils/notificationHelper'

const OPTIONS = [
  { key: 'newMaterialsFromTutors', label: 'New materials from tutors' },
  { key: 'newClassroomsFromTutors', label: 'New classrooms from tutors' },
  { key: 'sessionReminders', label: 'Session reminders' },
  { key: 'materialVerificationUpdates', label: 'Material verification updates' },
  { key: 'joinRequestUpdates', label: 'Join request updates' },
  { key: 'materialUpdatesAndNewVersions', label: 'Material updates and new versions' },
]

export function NotificationSettings({ userId }) {
  const [tick, setTick] = useState(0)

  const prefs = useMemo(() => {
    if (!userId) return { ...DEFAULT_NOTIFICATION_PREFERENCES }
    return getUserNotificationPreferences(userId)
  }, [userId, tick])

  const toggle = (key) => {
    if (!userId) return
    const ok = setUserNotificationPreferences(userId, { [key]: !prefs[key] })
    if (ok) {
      setTick((prev) => prev + 1)
      showToast('Notification preferences updated', 'success', 2200)
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Notification Settings</h2>
      <div className="space-y-3">
        {OPTIONS.map((option) => (
          <label key={option.key} className="flex items-center justify-between gap-4">
            <span className="text-sm text-gray-700 dark:text-gray-300">{option.label}</span>
            <button
              type="button"
              onClick={() => toggle(option.key)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${prefs[option.key] ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-700'}`}
              aria-pressed={!!prefs[option.key]}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${prefs[option.key] ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </label>
        ))}
      </div>
    </div>
  )
}
