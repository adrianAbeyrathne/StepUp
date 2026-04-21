import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  Search,
  Filter,
  Mail,
  Calendar,
  Award,
  Ban,
  CheckCircle,
  X,
  Edit,
  Trash2,
} from 'lucide-react'
import { Button } from '../ui/Button'
import { mockUsers } from '../../data/mockData'
import { useAuth } from '../../context/AuthContext'

export function UserManagementPanel() {
  const { currentUser } = useAuth()
  const [selectedUser, setSelectedUser] = useState(null)
  const [filterRole, setFilterRole] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [actionType, setActionType] = useState('')
  const [users, setUsers] = useState([])

  const authHeaders = useMemo(() => {
    const savedToken = localStorage.getItem('authToken') || ''
    const fallbackToken = currentUser?.id ? `mock_token_${currentUser.id}` : ''
    const token = savedToken || fallbackToken
    return {
      Authorization: `Bearer ${token}`,
      'x-user-email': currentUser?.email || '',
      'x-user-name': currentUser?.fullName || currentUser?.name || '',
      'x-user-role': currentUser?.role || 'admin',
    }
  }, [currentUser?.id, currentUser?.email, currentUser?.fullName, currentUser?.name, currentUser?.role])

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const response = await fetch('/api/admin/users', { headers: authHeaders })
        const payload = await response.json().catch(() => ({}))
        if (!cancelled && response.ok) {
          setUsers(payload?.data || [])
          return
        }
      } catch {
        // ignore
      }

      if (!cancelled) {
        try {
          const local = JSON.parse(localStorage.getItem('registeredUsers') || '[]')
          const normalized = Array.isArray(local)
            ? local.map((user) => ({
              ...user,
              role: String(user?.role || 'student').toLowerCase(),
              status: user?.isBanned ? 'inactive' : (user?.status || 'active'),
            }))
            : []
          setUsers(normalized.length ? normalized : mockUsers)
        } catch {
          setUsers(mockUsers)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [authHeaders])

  // Filter users
  const filteredUsers = users.filter((user) => {
    const roleMatch =
      filterRole === 'all' ||
      (filterRole === 'student' && String(user.role || '').toLowerCase() === 'student') ||
      (filterRole === 'tutor' && String(user.role || '').toLowerCase() === 'tutor') ||
      (filterRole === 'admin' && String(user.role || '').toLowerCase() === 'admin')

    const statusMatch =
      filterStatus === 'all' ||
      (filterStatus === 'active' && (user.isBanned === false || user.status === 'active')) ||
      (filterStatus === 'inactive' && (user.isBanned === true || user.status === 'inactive'))

    const searchMatch =
      searchTerm === '' ||
      String(user.name || user.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(user.email || '').toLowerCase().includes(searchTerm.toLowerCase())

    return roleMatch && statusMatch && searchMatch
  })

  const handleExecuteAction = async () => {
    if (selectedUser && actionType) {
      if (actionType === 'warn') {
        await fetch(`/api/admin/users/${selectedUser._id || selectedUser.id}/warn`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ message: 'Please avoid inappropriate content. This is a warning.' }),
        })
      }
      if (actionType === 'ban') {
        await fetch(`/api/admin/users/${selectedUser._id || selectedUser.id}/ban`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ reason: 'Policy violation' }),
        })
      }
      if (actionType === 'unban') {
        await fetch(`/api/admin/users/${selectedUser._id || selectedUser.id}/unban`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
        })
      }

      try {
        const response = await fetch('/api/admin/users', { headers: authHeaders })
        const payload = await response.json().catch(() => ({}))
        if (response.ok) setUsers(payload?.data || [])
      } catch {
        // ignore
      }
      setSelectedUser(null)
      setActionType('')
    }
  }

  const getRoleBadge = (role) => {
    const safeRole = String(role || 'student').toLowerCase()
    const badges = {
      student: { bg: 'bg-blue-100', text: 'text-blue-700 dark:text-blue-400' },
      tutor: { bg: 'bg-emerald-100', text: 'text-emerald-700 dark:text-emerald-400' },
      admin: { bg: 'bg-purple-100', text: 'text-purple-700 dark:text-purple-400' },
    }
    const badge = badges[safeRole] || badges.student
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.bg} dark:${badge.bg.replace('100', '900/30')} ${badge.text}`}>
        {safeRole.charAt(0).toUpperCase() + safeRole.slice(1)}
      </span>
    )
  }

  const getStatusBadge = (status, isBanned) => {
    if (isBanned) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
          Banned
        </span>
      )
    }
    const safeStatus = String(status || 'active').toLowerCase()
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
        safeStatus === 'active'
          ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
          : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
      }`}>
        {safeStatus.charAt(0).toUpperCase() + safeStatus.slice(1)}
      </span>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
          User Management 👥
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Manage user accounts, roles, and permissions.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-2">
            <Users className="h-5 w-5 text-blue-600" />
            <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              Total Users
            </h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {mockUsers.length}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-2">
            <Award className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              Tutors
            </h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {mockUsers.filter((u) => u.role === 'tutor').length}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
              Active Users
            </h3>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {mockUsers.filter((u) => u.status === 'active').length}
          </p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Users List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex gap-3 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
                  Role
                </label>
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">All Roles</option>
                  <option value="student">Student</option>
                  <option value="tutor">Tutor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
                  Status
                </label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {/* Users List */}
          <div className="space-y-2">
            {filteredUsers.length > 0 ? (
              <AnimatePresence>
                {filteredUsers.map((user, index) => (
                  <motion.div
                    key={user.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: index * 0.03 }}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedUser?.id === user.id
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-primary-300'
                    }`}
                    onClick={() => setSelectedUser(user)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {user.name}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1 mt-1">
                          <Mail className="h-3.5 w-3.5" />
                          {user.email}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-500 flex items-center gap-1 mt-2">
                          <Calendar className="h-3.5 w-3.5" />
                          Joined{' '}
                          {new Date(user.joinedDate).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {getRoleBadge(user.role)}
                        {getStatusBadge(user.status, user.isBanned)}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 dark:text-gray-400">
                  No users match your filters
                </p>
              </div>
            )}
          </div>
        </div>

        {/* User Details Panel */}
        <div className="space-y-4">
          {selectedUser ? (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 sticky top-[100px]"
            >
              <div className="mb-4">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  User Details
                </h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Name:</span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {selectedUser.name}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Email:</span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {selectedUser.email}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Role:</span>
                    <div className="mt-1">{getRoleBadge(selectedUser.role)}</div>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Status:</span>
                    <div className="mt-1">
                      {getStatusBadge(selectedUser.status, selectedUser.isBanned)}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">
                      Joined:
                    </span>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {new Date(
                        selectedUser.joinedDate,
                      ).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Admin Action
                </label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 mb-4"
                >
                  <option value="">Select action...</option>
                  <option value="edit">Edit User</option>
                  <option value="verify">Verify User</option>
                  <option value="suspend">Suspend User</option>
                  <option value="ban">Ban User</option>
                  <option value="delete">Delete Account</option>
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <Button
                  leftIcon={<Edit className="h-4 w-4" />}
                  onClick={handleExecuteAction}
                  disabled={!actionType}
                  className={!actionType ? 'opacity-50 cursor-not-allowed' : ''}
                >
                  Execute Action
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setSelectedUser(null)}
                >
                  Clear Selection
                </Button>
              </div>
            </motion.div>
          ) : (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 text-center text-gray-500 dark:text-gray-400">
              <p>Select a user to manage</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
