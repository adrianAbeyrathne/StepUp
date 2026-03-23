import React, { useState, createContext, useContext, useEffect } from 'react'

const AuthContext = createContext(undefined)

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Initialize auth state from localStorage on mount
  useEffect(() => {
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
      localStorage.setItem('currentUser', JSON.stringify(user))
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
    }
    
    users.push(newUser)
    localStorage.setItem('registeredUsers', JSON.stringify(users))
    
    return { success: true, user: newUser }
  }

  const logout = () => {
    localStorage.removeItem('currentUser')
    setCurrentUser(null)
  }

  const switchRole = (role) => {
    // For demo purposes - switches the role of current user
    if (currentUser) {
      const updated = { ...currentUser, role }
      setCurrentUser(updated)
      localStorage.setItem('currentUser', JSON.stringify(updated))
    }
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
        switchRole,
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
