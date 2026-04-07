import React, { useState } from 'react'
import { X, Search, UserPlus } from 'lucide-react'
import { Avatar } from './Avatar'
import { mockUsers } from '../../data/mockData'

function userIdOf(user) {
  return user?.id || user?._id || user?.email || ''
}

function userNameOf(user) {
  return user?.fullName || user?.name || user?.email || 'Unknown'
}

function userRoleOf(user) {
  return user?.role || 'student'
}

function getSearchPool() {
  const fromStorage = (() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('registeredUsers') || '[]')
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })()

  const mock = Array.isArray(mockUsers) ? mockUsers : []
  const merged = [...fromStorage, ...mock].filter((user) => user && typeof user === 'object')
  const unique = new Map()
  merged.forEach((user) => {
    const uid = userIdOf(user)
    if (!uid) return
    if (!unique.has(uid)) unique.set(uid, user)
  })
  return Array.from(unique.values())
}

export function UserParticipantSelector({ participants = [], onChange, label = 'Participants' }) {
  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])

  const searchUsers = (query) => {
    setSearch(query)
    if (!query.trim()) {
      setResults([])
      return
    }
    try {
      const q = query.toLowerCase()
      const participantIds = new Set(participants.map((p) => String(p?.id || '')).filter(Boolean))
      const users = getSearchPool()
      const filtered = users
        .filter((u) => {
          const uid = String(userIdOf(u))
          const name = userNameOf(u).toLowerCase()
          return uid && !participantIds.has(uid) && name.includes(q)
        })
        .sort((a, b) => {
          const an = userNameOf(a).toLowerCase()
          const bn = userNameOf(b).toLowerCase()
          const aStarts = an.startsWith(q) ? 1 : 0
          const bStarts = bn.startsWith(q) ? 1 : 0
          if (aStarts !== bStarts) return bStarts - aStarts
          return an.localeCompare(bn)
        })
      setResults(filtered.slice(0, 8))
    } catch {
      setResults([])
    }
  }

  const addParticipant = (user) => {
    const uid = userIdOf(user)
    if (!uid) return
    const updated = [...participants, {
      id: uid,
      name: userNameOf(user),
      role: userRoleOf(user),
      email: user?.email || '',
    }]
    if (onChange) onChange(updated)
    setSearch('')
    setResults([])
  }

  const removeParticipant = (id) => {
    const updated = participants.filter((p) => p.id !== id)
    if (onChange) onChange(updated)
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </label>

      <div className="relative">
        <div className="flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2">
          <Search className="h-4 w-4 text-gray-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search StepUp users by name..."
            value={search}
            onChange={(e) => searchUsers(e.target.value)}
            className="flex-1 bg-transparent text-sm text-gray-900 dark:text-white outline-none placeholder-gray-400"
          />
        </div>

        {results.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 overflow-hidden">
            {results.map((user) => (
              <button
                key={userIdOf(user)}
                type="button"
                onClick={() => addParticipant(user)}
                className="w-full flex items-center gap-3 px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left"
              >
                <Avatar
                  name={userNameOf(user)}
                  size="sm"
                />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {userNameOf(user)}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">
                    {userRoleOf(user)}
                  </p>
                </div>
                <UserPlus className="h-4 w-4 text-primary-500 ml-auto" />
              </button>
            ))}
          </div>
        )}
      </div>

      {participants.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {participants.map((p) => (
            <div
              key={p.id}
              className="inline-flex items-center gap-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-3 py-1.5 rounded-full text-sm font-medium"
            >
              <Avatar name={p.name} size="sm" />
              <span>{p.name}</span>
              <button
                type="button"
                onClick={() => removeParticipant(p.id)}
                className="hover:text-red-500 transition-colors ml-1"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-400">
        Search for StepUp users to add as participants.
        Added participants will receive a notification.
      </p>
    </div>
  )
}