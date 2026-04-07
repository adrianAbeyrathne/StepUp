import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GraduationCap, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { showToast } from '../components/ui/Toast'

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [knownAccounts, setKnownAccounts] = useState([])
  const [showAccountPicker, setShowAccountPicker] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const emailFieldWrapRef = useRef(null)

  useEffect(() => {
    const fromUsers = (() => {
      try {
        const parsed = JSON.parse(localStorage.getItem('registeredUsers') || '[]')
        if (!Array.isArray(parsed)) return []
        return parsed
          .map((item) => ({
            email: String(item?.email || '').trim().toLowerCase(),
            password: String(item?.password || ''),
          }))
          .filter((item) => item.email)
      } catch {
        return []
      }
    })()

    const fromHints = (() => {
      try {
        const parsed = JSON.parse(localStorage.getItem('stepupAccountHints') || '[]')
        if (!Array.isArray(parsed)) return []
        return parsed
          .map((item) => ({
            email: String(item || '').trim().toLowerCase(),
            password: '',
          }))
          .filter((item) => item.email)
      } catch {
        return []
      }
    })()

    const byEmail = new Map()
    ;[...fromUsers, ...fromHints].forEach((item) => {
      const existing = byEmail.get(item.email)
      if (!existing) {
        byEmail.set(item.email, item)
        return
      }
      if (!existing.password && item.password) {
        byEmail.set(item.email, item)
      }
    })

    setKnownAccounts(Array.from(byEmail.values()))
  }, [])

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!emailFieldWrapRef.current) return
      if (!emailFieldWrapRef.current.contains(event.target)) {
        setShowAccountPicker(false)
      }
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick)
    }
  }, [])

  const pickAccount = (account) => {
    setEmail(account.email)
    if (account.password) setPassword(account.password)
    setShowAccountPicker(false)
    setErrors({})
  }

  const filteredAccounts = knownAccounts.filter((account) => {
    const q = email.trim().toLowerCase()
    if (!q) return true
    return account.email.includes(q)
  })

  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    const newErrors = {}

    if (!email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!validateEmail(email)) {
      newErrors.email = 'Please enter a valid email address'
    }

    if (!password) {
      newErrors.password = 'Password is required'
    }

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      return
    }

    setIsLoading(true)

    try {
      const result = login(email.trim().toLowerCase(), password)

      if (result.success) {
        showToast(`Welcome back, ${result.user.fullName}!`, 'success')
        
        // Redirect based on role
        setTimeout(() => {
          const role = result.user.role
          if (role === 'student') {
            navigate('/dashboard')
          } else if (role === 'tutor') {
            navigate('/tutor-dashboard')
          } else if (role === 'admin') {
            navigate('/admin-dashboard')
          } else {
            navigate('/dashboard')
          }
        }, 500)
      } else {
        showToast('Invalid email or password. Please try again.', 'error')
      }
    } catch (error) {
      showToast('An error occurred during login', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEmailChange = (e) => {
    setEmail(e.target.value)
    if (errors.email) {
      setErrors(prev => ({ ...prev, email: '' }))
    }
  }

  const handlePasswordChange = (e) => {
    setPassword(e.target.value)
    if (errors.password) {
      setErrors(prev => ({ ...prev, password: '' }))
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-2">
      {/* Left Side - Decorative */}
      <div className="hidden md:flex flex-col justify-center items-center bg-primary-700 text-white p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1500&q=80')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        {/* Decorative blobs */}
        <div className="absolute top-20 left-10 w-64 h-64 bg-primary-500/30 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-accent-600/20 rounded-full blur-3xl" />

        <div className="relative z-10 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/20">
            <GraduationCap className="h-10 w-10" />
          </div>
          <h1 className="text-4xl font-bold font-display mb-4">
            Welcome Back!
          </h1>
          <p className="text-lg text-primary-100 max-w-sm">
            Continue your academic journey with StepUp. Connect, collaborate,
            and grow.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4 text-center">
            {[
              ['2,400+', 'Students'],
              ['1,200+', 'Resources'],
              ['180+', 'Tutors'],
            ].map(([val, lbl]) => (
              <div
                key={lbl}
                className="bg-white/10 rounded-xl p-3 backdrop-blur-sm border border-white/10"
              >
                <div className="text-xl font-bold font-display">{val}</div>
                <div className="text-xs text-primary-200">{lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex flex-col justify-center p-8 md:p-16 bg-white dark:bg-gray-900">
        <div className="max-w-md mx-auto w-full space-y-8">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 md:hidden">
            <GraduationCap className="h-8 w-8 text-primary-600" />
            <span className="text-xl font-bold font-display text-gray-900 dark:text-white">
              StepUp
            </span>
          </div>

          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
              Sign In
            </h2>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Don't have an account?{' '}
              <button
                onClick={() => navigate('/register')}
                className="text-primary-600 hover:underline font-medium"
              >
                Sign Up
              </button>
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5" autoComplete="on">
            {/* Email */}
            <div ref={emailFieldWrapRef}>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={handleEmailChange}
                  onFocus={() => setShowAccountPicker(true)}
                  placeholder="you@university.lk"
                  autoComplete="username"
                  inputMode="email"
                  spellCheck={false}
                  className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                    errors.email
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                  } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors`}
                />
                {showAccountPicker && filteredAccounts.length > 0 && (
                  <div className="absolute z-20 mt-1 w-full max-h-56 overflow-auto rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg">
                    {filteredAccounts.slice(0, 10).map((account) => (
                      <button
                        key={account.email}
                        type="button"
                        onClick={() => pickAccount(account)}
                        className="w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 border-b last:border-b-0 border-gray-100 dark:border-gray-700"
                      >
                        <p className="text-sm text-gray-900 dark:text-white">{account.email}</p>
                        {account.password && (
                          <p className="text-xs text-gray-500 dark:text-gray-400">••••••••</p>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {errors.email && (
                <p className="mt-1 text-sm text-red-500">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={handlePasswordChange}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className={`w-full pl-10 pr-12 py-2 rounded-lg border ${
                    errors.password
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                  } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-500">{errors.password}</p>
              )}
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-gray-600 dark:text-gray-400 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 text-primary-600"
                />
                Remember me
              </label>
              <a href="#" className="text-primary-600 hover:underline">
                Forgot password?
              </a>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isLoading}
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>

          <p className="text-center text-xs text-gray-400">
            <button
              onClick={() => navigate('/')}
              className="hover:text-primary-600 transition-colors"
            >
              ← Back to home
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
