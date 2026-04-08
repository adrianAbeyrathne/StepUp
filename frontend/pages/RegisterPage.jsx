import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  User,
  BookOpen,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { useAuth } from '../context/AuthContext'
import { showToast } from '../components/ui/Toast'

export function RegisterPage() {
  const navigate = useNavigate()
  const { register, autoSignUp } = useAuth()
  
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
  })
  
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const [passwordStrength, setPasswordStrength] = useState(0)

  const roles = [
    {
      id: 'student',
      title: 'Student',
      icon: User,
      desc: 'Access resources and join classrooms.',
    },
    {
      id: 'tutor',
      title: 'Tutor',
      icon: BookOpen,
      desc: 'Host sessions and share knowledge.',
    },
    {
      id: 'representative',
      title: 'Representative',
      icon: Users,
      desc: 'Support classrooms and coordinate peers.',
    },
    {
      id: 'admin',
      title: 'Admin',
      icon: ShieldCheck,
      desc: 'Verify content and moderate.',
    },
  ]

  // Validation functions
  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }

  const calculatePasswordStrength = (pwd) => {
    let strength = 0
    if (pwd.length >= 8) strength += 1
    if (/[A-Z]/.test(pwd)) strength += 1
    if (/[0-9]/.test(pwd)) strength += 1
    if (/[!@#$%^&*]/.test(pwd)) strength += 1
    return strength
  }

  const getPasswordStrengthLabel = (strength) => {
    if (strength < 2) return 'Weak'
    if (strength < 3) return 'Medium'
    return 'Strong'
  }

  const getPasswordStrengthColor = (strength) => {
    if (strength < 2) return 'bg-red-500'
    if (strength < 3) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))

    // Calculate password strength in real-time
    if (name === 'password') {
      const strength = calculatePasswordStrength(value)
      setPasswordStrength(strength)
    }

    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: '',
      }))
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    } else if (formData.fullName.trim().length < 3) {
      newErrors.fullName = 'Full name must be at least 3 characters'
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address'
    }

    if (!formData.password) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters'
    } else if (!/[A-Z]/.test(formData.password)) {
      newErrors.password = 'Password must contain at least one uppercase letter'
    } else if (!/[0-9]/.test(formData.password)) {
      newErrors.password = 'Password must contain at least one number'
    } else if (!/[!@#$%^&*]/.test(formData.password)) {
      newErrors.password = 'Password must contain at least one special character (!@#$%^&*)'
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    if (!formData.role) {
      newErrors.role = 'Please select a role'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSignUp = async (e) => {
    e.preventDefault()

    const isEmptySignup =
      !formData.fullName.trim() &&
      !formData.email.trim() &&
      !formData.password &&
      !formData.confirmPassword

    if (isEmptySignup) {
      setErrors({})
      setIsLoading(true)

      try {
        const desiredRole = formData.role || 'student'
        const result = await autoSignUp({ role: desiredRole })

        if (result?.success) {
          const name = result?.user?.fullName || result?.user?.name || 'StepUp User'
          showToast(`Signed in as ${name}`, 'success')

          setTimeout(() => {
            const role = String(result?.user?.role || '').trim().toLowerCase()
            if (role === 'admin') {
              navigate('/admin-dashboard')
            } else if (role === 'tutor') {
              navigate('/tutor-dashboard')
            } else {
              navigate('/dashboard')
            }
          }, 400)

          return
        }

        showToast('Auto sign up failed. Please try again.', 'error')
      } catch {
        showToast('Auto sign up failed. Please try again.', 'error')
      } finally {
        setIsLoading(false)
      }

      return
    }

    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    try {
      const userData = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: formData.role,
      }

      const result = await register(userData)

      if (result.success) {
        showToast('Account created successfully! Please login.', 'success')
        setTimeout(() => {
          navigate('/login')
        }, 1500)
      } else {
        showToast(result.error, 'error')
      }
    } catch (error) {
      showToast('An error occurred during registration', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center mb-6">
          <GraduationCap className="h-12 w-12 text-primary-600" />
        </div>
        <h2 className="text-center text-3xl font-bold text-gray-900 dark:text-white font-display">
          Create your account
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
          Already have an account?{' '}
          <button
            onClick={() => navigate('/login')}
            className="font-medium text-primary-600 hover:text-primary-500"
          >
            Sign in
          </button>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white dark:bg-gray-800 py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-gray-200 dark:border-gray-700">
          <form onSubmit={handleSignUp} className="space-y-5">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                Full Name
              </label>
              <input
                type="text"
                name="fullName"
                autoComplete="name"
                value={formData.fullName}
                onChange={handleInputChange}
                placeholder="John Doe"
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.fullName
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors`}
              />
              {errors.fullName && (
                <p className="mt-1 text-sm text-red-500">{errors.fullName}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="john@university.lk"
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.email
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors`}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-500">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                Password
              </label>
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="••••••••"
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.password
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors`}
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-500">{errors.password}</p>
              )}
              
              {/* Password Strength Indicator */}
              {formData.password && (
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-xs text-gray-600 dark:text-gray-400">
                      Password strength:
                    </label>
                    <span className={`text-xs font-medium ${
                      passwordStrength < 2 ? 'text-red-500' :
                      passwordStrength < 3 ? 'text-yellow-500' :
                      'text-green-500'
                    }`}>
                      {getPasswordStrengthLabel(passwordStrength)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${getPasswordStrengthColor(passwordStrength)} transition-all`}
                      style={{ width: `${(passwordStrength / 4) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Must contain: 8+ characters, uppercase letter, number, and special character (!@#$%^&*)
                  </p>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                autoComplete="new-password"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                placeholder="••••••••"
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.confirmPassword
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500'
                } bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-colors`}
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-red-500">{errors.confirmPassword}</p>
              )}
            </div>

            {/* Role Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                Select Your Role
              </label>
              <div className="grid grid-cols-1 gap-2">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({ ...prev, role: r.id }))
                      if (errors.role) {
                        setErrors(prev => ({ ...prev, role: '' }))
                      }
                    }}
                    className={`flex items-center p-3 border rounded-lg transition-all text-left ${
                      formData.role === r.id
                        ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20 ring-1 ring-primary-600'
                        : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-full mr-3 ${
                        formData.role === r.id
                          ? 'bg-primary-100 text-primary-600'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-500'
                      }`}
                    >
                      <r.icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p
                        className={`font-semibold text-sm ${
                          formData.role === r.id
                            ? 'text-primary-900 dark:text-primary-100'
                            : 'text-gray-900 dark:text-white'
                        }`}
                      >
                        {r.title}
                      </p>
                      <p className="text-xs text-gray-500">{r.desc}</p>
                    </div>
                    {formData.role === r.id && (
                      <div className="w-5 h-5 rounded-full bg-primary-600 flex items-center justify-center ml-2">
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
              {errors.role && (
                <p className="mt-1 text-sm text-red-500">{errors.role}</p>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </Button>

            <p className="text-center text-sm text-gray-600 dark:text-gray-400">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="font-medium text-primary-600 hover:text-primary-500"
              >
                Sign in
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
