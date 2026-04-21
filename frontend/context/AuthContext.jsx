import React, { useState, createContext, useContext, useEffect } from 'react'
import { ensureUserDefaults } from '../utils/contentWorkflow'
import { migrateLegacyUsersToApi } from '../utils/legacyUserMigration'

const AuthContext = createContext(undefined)
const ACCOUNT_HINTS_KEY = 'stepupAccountHints'
const USERS_KEY = 'registeredUsers'
const USERS_BACKUP_KEY = 'registeredUsers_backup'

function readArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function normalizeRole(role) {
  const value = String(role || '').trim().toLowerCase()
  if (value === 'student') return 'student'
  if (value === 'tutor') return 'tutor'
  if (value === 'representative' || value === 'rep') return 'representative'
  if (value === 'admin') return 'admin'
  return 'student'
}

function toApiRole(role) {
  const value = normalizeRole(role)
  if (value === 'student') return 'Student'
  if (value === 'tutor') return 'Tutor'
  if (value === 'representative') return 'Representative'
  if (value === 'admin') return 'Admin'
  return 'Student'
}

function safeParseUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function safeParseUsersBackup() {
  try {
    const raw = localStorage.getItem(USERS_BACKUP_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function normalizeUser(user) {
  return {
    ...user,
    fullName: user?.fullName || user?.name || 'Unknown User',
    name: user?.name || user?.fullName || 'Unknown User',
    email: String(user?.email || '').trim().toLowerCase(),
    role: normalizeRole(user?.role),
    trustScore: typeof user?.trustScore === 'number' ? user.trustScore : 100,
  }
}

function saveUsers(users) {
  const normalized = (Array.isArray(users) ? users : []).map(normalizeUser).filter((user) => user.email)
  localStorage.setItem(USERS_KEY, JSON.stringify(normalized))
  localStorage.setItem(USERS_BACKUP_KEY, JSON.stringify(normalized))
  return normalized
}

function bootstrapUsers() {
  const existing = safeParseUsers()
  if (existing.length > 0) {
    return saveUsers(existing)
  }

  const fromBackup = safeParseUsersBackup()
  if (fromBackup.length > 0) {
    return saveUsers(fromBackup)
  }

  return saveUsers([])
}

async function hydrateUsersFromApiIfNeeded() {
  const existing = safeParseUsers()
  if (existing.length > 0) return

  try {
    const response = await fetch('/api/auth/dev/users')
    const payload = await response.json().catch(() => ({}))
    const rows = Array.isArray(payload?.data) ? payload.data : []
    if (!response.ok || rows.length === 0) return

    const mapped = rows.map((user, index) => normalizeUser({
      id: user?.id || user?._id || `u_${Date.now()}_${index}`,
      fullName: user?.fullName || user?.name || 'User',
      name: user?.name || user?.fullName || 'User',
      email: user?.email || '',
      role: user?.role,
      trustScore: user?.trustScore,
    }))

    if (mapped.length > 0) {
      saveUsers(mapped)
    }
  } catch {
    // Dev hint hydration is best-effort.
  }
}

function rememberAccountHint(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase()
  if (!normalizedEmail) return
  const hints = readArray(ACCOUNT_HINTS_KEY)
  const next = [normalizedEmail, ...hints.filter((item) => String(item || '').toLowerCase() !== normalizedEmail)].slice(0, 12)
  localStorage.setItem(ACCOUNT_HINTS_KEY, JSON.stringify(next))
}

async function seedDevTestAccounts() {
  // Keep dev login accounts synchronized for local testing.
  if (!import.meta.env.DEV) return
  try {
    await fetch('/api/auth/dev/seed-test-accounts', { method: 'POST' })
  } catch {
    // Best-effort only; login flow should continue even if this fails.
  }
}

function generateAutoPassword() {
  const seed = Math.floor(100000 + Math.random() * 900000)
  return `StepUp!${seed}A1`
}

function generateAutoEmail() {
  const stamp = Date.now()
  return `stepup_${stamp}@stepup.local`
}

function generateAutoName() {
  const suffix = String(Date.now()).slice(-4)
  return `StepUp User ${suffix}`
}


export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    bootstrapUsers()
    ensureUserDefaults()
    seedDevTestAccounts().catch(() => {
      // Seeding is optional and should not block app startup.
    })
    hydrateUsersFromApiIfNeeded().catch(() => {
      // Hint hydration is optional.
    })
    migrateLegacyUsersToApi().catch(() => {
      // Migration is best-effort and should not block app startup.
    })
    const stored = localStorage.getItem('currentUser')
    if (stored) {
      try {
        setCurrentUser(JSON.parse(stored))
      } catch (error) {
        console.error('Failed to parse stored user:', error)
        localStorage.removeItem('currentUser')
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (email, password) => {
    const normalizedEmail = String(email || '').trim().toLowerCase()
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password }),
      })
      const payload = await response.json().catch(() => ({}))
      if (response.ok && payload?.success && payload?.data?.user) {
        const apiUser = payload.data.user
        const resolvedUser = normalizeUser({
          id: apiUser.id || apiUser._id || `user_${Date.now()}`,
          fullName: apiUser.fullName || apiUser.name || 'User',
          name: apiUser.name || apiUser.fullName || 'User',
          email: apiUser.email || normalizedEmail,
          role: apiUser.role,
          trustScore: apiUser.trustScore,
        })

        const existingUsers = safeParseUsers()
        const merged = [
          resolvedUser,
          ...existingUsers.filter((item) => String(item?.email || '').trim().toLowerCase() !== resolvedUser.email),
        ]
        saveUsers(merged)

        localStorage.setItem('currentUser', JSON.stringify(resolvedUser))
        localStorage.setItem('authToken', payload?.data?.token || '')
        rememberAccountHint(resolvedUser.email)
        setCurrentUser(resolvedUser)
        return { success: true, user: resolvedUser, token: payload?.data?.token || '' }
      }

      // If backend is reachable but auth failed, trust backend response.
      if (response.status === 400 || response.status === 401) {
        return { success: false, error: payload?.message || 'Invalid email or password' }
      }

      return { success: false, error: payload?.message || 'Login failed. Please try again.' }
    } catch {
      return { success: false, error: 'Unable to reach server. Please check backend connection and try again.' }
    }
  }

  const register = async (userData) => {
    const nextEmail = String(userData?.email || '').trim().toLowerCase()

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: userData?.fullName || userData?.name || '',
          email: nextEmail,
          password: String(userData?.password || ''),
          role: toApiRole(userData?.role),
        }),
      })

      const payload = await response.json().catch(() => ({}))

      if (!response.ok || !payload?.success || !payload?.data?.user) {
        return { success: false, error: payload?.message || 'Registration failed' }
      }

      const apiUser = payload.data.user
      const normalizedUser = normalizeUser({
        id: apiUser.id || apiUser._id || `user_${Date.now()}`,
        fullName: apiUser.name || apiUser.fullName || userData?.fullName || 'StepUp User',
        name: apiUser.name || apiUser.fullName || userData?.fullName || 'StepUp User',
        email: apiUser.email || nextEmail,
        role: apiUser.role,
        trustScore: apiUser.trustScore,
      })

      const users = safeParseUsers()
      const merged = [
        normalizedUser,
        ...users.filter((u) => String(u?.email || '').trim().toLowerCase() !== normalizedUser.email),
      ]
      saveUsers(merged)
      rememberAccountHint(normalizedUser.email)

      return { success: true, user: normalizedUser }
    } catch {
      return { success: false, error: 'Unable to reach server. Please start backend and try again.' }
    }
  }

  const autoSignUp = async (options = {}) => {
    const role = normalizeRole(options?.role) || 'student'

    const email = String(options?.email || '').trim().toLowerCase() || generateAutoEmail()
    const fullName = String(options?.fullName || '').trim() || generateAutoName()
    const password = String(options?.password || '') || generateAutoPassword()

    // Prefer real backend accounts when available.
    try {
      const reg = await register({ fullName, email, password, role })
      if (reg?.success) {
        const loggedIn = await login(email, password)
        if (loggedIn?.success) {
          return { success: true, user: loggedIn.user, mode: 'api' }
        }
      }
    } catch {
      // Fall through to local.
    }

    // Local fallback: create a minimal local user + mock token.
    const localUser = normalizeUser({
      id: `local_${Date.now()}`,
      fullName,
      name: fullName,
      email,
      role,
      trustScore: 100,
    })

    const existingUsers = safeParseUsers()
    const merged = [
      localUser,
      ...existingUsers.filter((item) => String(item?.email || '').trim().toLowerCase() !== localUser.email),
    ]

    saveUsers(merged)
    localStorage.setItem('currentUser', JSON.stringify(localUser))
    localStorage.setItem('authToken', 'mock-token')
    rememberAccountHint(localUser.email)
    setCurrentUser(localUser)

    return { success: true, user: localUser, mode: 'local' }
  }

  const logout = () => {
    localStorage.removeItem('currentUser')
    localStorage.removeItem('authToken')
    setCurrentUser(null)
  }

  const isAdmin = currentUser?.role === 'admin'
  const isTutor = currentUser?.role === 'tutor'
  const isRep = currentUser?.role === 'representative'
  const isStudent = currentUser?.role === 'student'
  const isAuthenticated = !!currentUser

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        isLoading,
        login,
        register,
        autoSignUp,
        logout,
        isAdmin,
        isTutor,
        isRep,
        isStudent,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
