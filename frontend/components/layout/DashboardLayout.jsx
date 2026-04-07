import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { NotificationsPanel } from '../notifications/NotificationsPanel'
import { useAuth } from '../../context/AuthContext'

export function DashboardLayout({ children, title }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [notificationsRefreshTick, setNotificationsRefreshTick] = useState(0)
  const { currentUser } = useAuth()

  const handleNotificationsClose = (closePanel = true) => {
    setNotificationsRefreshTick((prev) => prev + 1)
    if (closePanel) setIsNotificationsOpen(false)
  }

  useEffect(() => {
    const openPanel = () => setIsNotificationsOpen(true)
    window.addEventListener('open-notifications-panel', openPanel)
    return () => window.removeEventListener('open-notifications-panel', openPanel)
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-black transition-colors duration-300">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

      <div
        className={`flex flex-col min-h-screen transition-all duration-300 ${isSidebarOpen ? 'md:ml-[280px]' : 'md:ml-[80px]'}`}
      >
        <Header
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          title={title}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
        />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-x-hidden">
          <motion.div
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.4,
            }}
            className="max-w-7xl mx-auto w-full"
          >
            {children}
          </motion.div>
        </main>
      </div>

      <NotificationsPanel
        isOpen={isNotificationsOpen}
        onClose={handleNotificationsClose}
        currentUser={currentUser}
        refreshTick={notificationsRefreshTick}
      />
    </div>
  )
}
