import { useMemo } from 'react'
import { X } from 'lucide-react'
import { Badge } from './Badge'

function safeUsers() {
  try {
    const parsed = JSON.parse(localStorage.getItem('registeredUsers') || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function userLabel(user) {
  return user?.fullName || user?.name || user?.email || 'Unknown User'
}

export function UserParticipantSelector({
  currentUser,
  participants,
  query,
  onQueryChange,
  onAdd,
  onRemove,
}) {
  const users = useMemo(() => safeUsers(), [])
  const selectedIds = useMemo(() => new Set((participants || []).map((p) => p.id?.toString())), [participants])

  const filtered = useMemo(() => {
    const q = String(query || '').trim().toLowerCase()
    if (!q) return []
    return users
      .filter((user) => {
        if (!user?.id) return false
        if (currentUser?.id?.toString() === user.id?.toString()) return false
        if (selectedIds.has(user.id?.toString())) return false
        const name = userLabel(user).toLowerCase()
        return name.includes(q)
      })
      .slice(0, 8)
  }, [users, query, currentUser?.id, selectedIds])

  return (
    <div className="space-y-2">
      <input
        type="text"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search StepUp users by name"
        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm"
      />

      {filtered.length > 0 && (
        <div className="max-h-48 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
          {filtered.map((user) => (
            <button
              key={user.id}
              type="button"
              className="w-full flex items-center justify-between gap-3 px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-800"
              onClick={() => onAdd({
                id: user.id,
                name: userLabel(user),
                role: user.role || 'student',
                avatar: user.avatar || '',
              })}
            >
              <div className="flex items-center gap-2 text-left">
                {user.avatar ? (
                  <img src={user.avatar} alt={userLabel(user)} className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center text-xs">
                    {userLabel(user).charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-sm text-gray-900 dark:text-white">{userLabel(user)}</span>
              </div>
              <Badge variant="secondary" size="sm">{user.role || 'student'}</Badge>
            </button>
          ))}
        </div>
      )}

      {participants?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {participants.map((person) => (
            <span
              key={person.id}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
            >
              {person.name}
              <button type="button" onClick={() => onRemove(person.id)}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
