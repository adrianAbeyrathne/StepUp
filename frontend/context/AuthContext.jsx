import React, { useState, createContext, useContext, useEffect } from 'react'
import { ensureUserDefaults } from '../utils/contentWorkflow'

const AuthContext = createContext(undefined)
const ACCOUNT_HINTS_KEY = 'stepupAccountHints'

function readArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function rememberAccountHint(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase()
  if (!normalizedEmail) return
  const hints = readArray(ACCOUNT_HINTS_KEY)
  const next = [normalizedEmail, ...hints.filter((item) => String(item || '').toLowerCase() !== normalizedEmail)].slice(0, 12)
  localStorage.setItem(ACCOUNT_HINTS_KEY, JSON.stringify(next))
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    ensureUserDefaults()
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

  const login = (email, password) => {
    const registered = localStorage.getItem('registeredUsers')
    const users = registered ? JSON.parse(registered) : []
    
    const user = users.find((u) => u.email === email && u.password === password)
    if (user) {
      if (user.suspended) {
        return { success: false, error: 'Your account is suspended. Please contact an administrator.' }
      }
      // Store user data and a mock token
      localStorage.setItem('currentUser', JSON.stringify(user))
      localStorage.setItem('authToken', 'mock_token_' + user.id)
      rememberAccountHint(user.email || email)
      setCurrentUser(user)
      return { success: true, user }
    }
    return { success: false, error: 'Invalid email or password' }
  }

  const register = (userData) => {
    const registered = localStorage.getItem('registeredUsers')
    let users = registered ? JSON.parse(registered) : []
    
    // Check if email already exists
    if (users.find((u) => u.email === userData.email)) {
      return { success: false, error: 'Email already registered' }
    }
    
    // Create new user with unique ID
    const newUser = {
      id: 'user_' + Date.now() + Math.random().toString(36).substr(2, 9),
      ...userData,
      trustScore: typeof userData.trustScore === 'number' ? userData.trustScore : 100,
    }
    
    users.push(newUser)
    localStorage.setItem('registeredUsers', JSON.stringify(users))
    rememberAccountHint(newUser.email)
    try {
      const activity = JSON.parse(localStorage.getItem('platformActivityLog') || '[]')
      const log = Array.isArray(activity) ? activity : []
      log.unshift({
        id: `act_${Date.now()}`,
        message: `New user registered: ${newUser.fullName || newUser.name || newUser.email}`,
        at: new Date().toISOString(),
      })
      localStorage.setItem('platformActivityLog', JSON.stringify(log.slice(0, 100)))
    } catch {
      // ignore
    }
    
    return { success: true, user: newUser }
  }

  const logout = () => {
    localStorage.removeItem('currentUser')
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
