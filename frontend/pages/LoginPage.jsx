import { useEffect, useMemo, useState } from 'react'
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
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [accountHints, setAccountHints] = useState([])

  useEffect(() => {
    const readHints = () => {
      try {
        const storedHints = JSON.parse(localStorage.getItem('stepupAccountHints') || '[]')
        const users = JSON.parse(localStorage.getItem('registeredUsers') || '[]')

        const hintEmails = Array.isArray(storedHints)
          ? storedHints.map((item) => String(item || '').trim().toLowerCase()).filter(Boolean)
          : []

        const userEmails = Array.isArray(users)
          ? users.map((user) => String(user?.email || '').trim().toLowerCase()).filter(Boolean)
          : []

        const merged = [...new Set([...hintEmails, ...userEmails])]
        setAccountHints(merged.slice(0, 20))
      } catch {
        setAccountHints([])
      }
    }

    readHints()
    window.addEventListener('focus', readHints)
    window.addEventListener('storage', readHints)
    return () => {
      window.removeEventListener('focus', readHints)
      window.removeEventListener('storage', readHints)
    }
  }, [])

  const filteredHints = useMemo(() => {
    const query = String(email || '').trim().toLowerCase()
    if (!query) return accountHints
    return accountHints.filter((item) => item.includes(query))
  }, [accountHints, email])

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
      const result = await login(email.trim().toLowerCase(), password)

      if (result.success) {
        const data = {
          data: {
            token: result.token || localStorage.getItem('authToken') || '',
            user: {
              id: result.user.id,
              name: result.user.name || result.user.fullName,
              fullName: result.user.fullName || result.user.name,
              email: result.user.email,
              role: result.user.role,
              trustScore: result.user.trustScore || 100,
            },
          },
        }

        localStorage.setItem('authToken', data.data.token)
        localStorage.setItem('currentUser', JSON.stringify({
          id: data.data.user.id,
          fullName: data.data.user.name || data.data.user.fullName,
          name: data.data.user.name || data.data.user.fullName,
          email: data.data.user.email,
          role: data.data.user.role,
          trustScore: data.data.user.trustScore || 100,
        }))

        showToast(`Welcome back, ${result.user.fullName}!`, 'success')
        
        // Redirect based on role
        setTimeout(() => {
          const role = String(result.user.role || '').trim().toLowerCase()
          if (role === 'admin') {
            navigate('/admin-dashboard')
          } else if (role === 'tutor') {
            navigate('/tutor-dashboard')
          } else if (role === 'student') {
            navigate('/dashboard')
          } else {
            navigate('/dashboard')
          }
        }, 500)
      } else {
        showToast(result.error || 'Invalid email or password. Please try again.', 'error')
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
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Demo accounts use password: <span className="font-semibold">password123</span>
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5" autoComplete="on" method="post" name="login">
            {/* Email */}
            <div>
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
                  placeholder="you@university.lk"
                  autoComplete="username"
                  list="stepup-login-accounts"
                  inputMode="email"
                  spellCheck={false}
                  className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                    errors.email
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                  } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors`}
                />
                <datalist id="stepup-login-accounts">
                  {filteredHints.map((hint) => (
                    <option key={hint} value={hint} />
                  ))}
                </datalist>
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
