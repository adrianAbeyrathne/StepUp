const USERS_KEY = 'registeredUsers'
const USERS_BACKUP_KEY = 'registeredUsers_backup'
const LEGACY_MIGRATED_KEY = 'legacyUsersMigratedToApi_v1'
const LEGACY_KEYS = [USERS_KEY, USERS_BACKUP_KEY]

function parseArray(value) {
  try {
    const parsed = JSON.parse(value || '[]')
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

function isBcryptHash(value) {
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(String(value || ''))
}

function readFromStorage(storage, key) {
  try {
    return parseArray(storage.getItem(key))
  } catch {
    return []
  }
}

function collectLegacyUsers() {
  const fromLocal = LEGACY_KEYS.flatMap((key) => readFromStorage(localStorage, key))
  const fromSession = LEGACY_KEYS.flatMap((key) => readFromStorage(sessionStorage, key))

  const candidates = [...fromLocal, ...fromSession]
    .map((user) => ({
      fullName: user?.fullName || user?.name || '',
      name: user?.name || user?.fullName || '',
      email: String(user?.email || '').trim().toLowerCase(),
      password: String(user?.password || ''),
      passwordHash: String(user?.passwordHash || ''),
      role: normalizeRole(user?.role),
    }))
    .filter((user) => {
      if (!user.email) return false
      if (user.passwordHash && isBcryptHash(user.passwordHash)) return true
      return user.password && user.password.length >= 6
    })

  const dedupedByEmail = Object.values(
    candidates.reduce((acc, user) => {
      if (!acc[user.email]) acc[user.email] = user
      return acc
    }, {})
  )

  return dedupedByEmail
}

function cleanupLegacyStorage() {
  // Keep local user caches so quick-login identity lists remain available in UI/browser.
  // Mark migration as done without destroying registered user snapshots.
  localStorage.setItem(LEGACY_MIGRATED_KEY, '1')
}

export async function migrateLegacyUsersToApi() {
  if (localStorage.getItem(LEGACY_MIGRATED_KEY) === '1') {
    return { success: true, skipped: true, reason: 'already-migrated' }
  }

  const users = collectLegacyUsers()
  if (users.length === 0) {
    localStorage.setItem(LEGACY_MIGRATED_KEY, '1')
    return { success: true, skipped: true, reason: 'no-legacy-users' }
  }

  const response = await fetch('/api/auth/import-legacy-users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ users }),
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok || !payload?.success) {
    return {
      success: false,
      message: payload?.message || 'Legacy migration failed',
    }
  }

  cleanupLegacyStorage()

  return {
    success: true,
    skipped: false,
    report: payload?.data || null,
  }
}
