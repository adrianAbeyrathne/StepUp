import React from 'react'
import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Library,
  Upload,
  Bell,
  ShieldCheck,
  Users,
  FileText,
  DollarSign,
  GraduationCap,
  Calendar,
  User,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Avatar } from '../ui/Avatar'

export function Sidebar({ isOpen, setIsOpen }) {
  const { currentUser, switchRole, isStudent, isTutor, isRep, isAdmin } =
    useAuth()
  const navItems = [
    {
      name: 'Dashboard',
      icon: LayoutDashboard,
      path: '/dashboard',
    },
    {
      name: 'Materials Library',
      icon: Library,
      path: '/library',
    },
    {
      name: 'Classrooms',
      icon: Users,
      path: '/classrooms',
    },
    {
      name: 'Sessions',
      icon: Calendar,
      path: '/sessions',
    },
    {
      name: 'Notifications',
      icon: Bell,
      path: '/notifications',
    },
  ]
  if (isStudent) {
    navItems.push(
      {
        name: 'My Downloads',
        icon: FileText,
        path: '/downloads',
      },
      {
        name: 'My Uploads',
        icon: Upload,
        path: '/my-uploads',
      },
    )
  }
  if (isTutor || isRep) {
    navItems.push(
      {
        name: 'Upload Material',
        icon: Upload,
        path: '/upload',
      },
      {
        name: 'My Uploads',
        icon: FileText,
        path: '/my-uploads',
      },
    )
  }
  if (isAdmin) {
    navItems.push(
      {
        name: 'Moderation',
        icon: ShieldCheck,
        path: '/admin/moderation',
      },
      {
        name: 'User Management',
        icon: Users,
        path: '/admin/users',
      },
      {
        name: 'Revenue',
        icon: DollarSign,
        path: '/admin/revenue',
      },
    )
  }
  // Add Profile link at the end for everyone
  navItems.push({
    name: 'Profile',
    icon: User,
    path: '/profile',
  })
  const sidebarVariants = {
    open: {
      width: '280px',
      transition: {
        duration: 0.3,
      },
    },
    closed: {
      width: '80px',
      transition: {
        duration: 0.3,
      },
    },
  }
  return (
    <motion.aside
      initial={false}
      animate={isOpen ? 'open' : 'closed'}
      variants={sidebarVariants}
      className="fixed left-0 top-0 h-screen bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 z-30 hidden md:flex flex-col"
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-gray-200 dark:border-gray-800">
        <GraduationCap className="h-8 w-8 text-primary-600" />
        {isOpen && (
          <span className="ml-3 text-xl font-bold font-display text-gray-900 dark:text-white">
            StepUp
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center px-3 py-2.5 rounded-lg transition-colors group ${isActive ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'}`
            }
          >
            <item.icon
              className={`h-5 w-5 flex-shrink-0 ${isOpen ? 'mr-3' : 'mx-auto'}`}
            />
            {isOpen && (
              <span className="font-medium truncate">{item.name}</span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-800">
        <div className={`flex items-center ${isOpen ? '' : 'justify-center'}`}>
          <Avatar name={currentUser.fullName || currentUser.name || 'User'} src={currentUser.avatar} size="sm" />
          {isOpen && (
            <div className="ml-3 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {currentUser.fullName || currentUser.name || 'User'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate capitalize">
                {currentUser.role}
              </p>
            </div>
          )}
        </div>

        {/* Role Switcher (Demo Only) */}
        {isOpen && (
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Switch Role (Demo)
            </p>
            <select
              className="w-full text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded p-1"
              value={currentUser.role}
              onChange={(e) => switchRole(e.target.value)}
            >
              <option value="student">Student</option>
              <option value="tutor">Tutor</option>
              <option value="representative">Representative</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        )}
      </div>
    </motion.aside>
  )
}
