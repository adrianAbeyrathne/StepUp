import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Shield, AlertTriangle, CheckCircle, XCircle, Eye } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { mockReports, mockMaterials } from '../data/mockData'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { StatusBadge } from '../components/materials/StatusBadge'
import { useAuth } from '../context/AuthContext'

export function AdminModeration() {
  const navigate = useNavigate()
  const { currentUser, isTutor, isAdmin } = useAuth()
  const [activeTab, setActiveTab] = useState('reports')
  const [allMaterials, setAllMaterials] = useState([])
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  // Check authorization
  const isAuthorized = isTutor || isAdmin
  
  // Load both uploaded materials and mock materials on mount
  useEffect(() => {
    if (!isAuthorized) {
      return // Don't load materials if not authorized
    }

    try {
      // Get user-created materials from localStorage
      const uploadedRaw = localStorage.getItem('uploadedMaterials')
      const uploaded = uploadedRaw ? JSON.parse(uploadedRaw) : []
      
      // Combine with mock materials
      const combined = Array.isArray(uploaded) ? [...uploaded, ...mockMaterials] : [...mockMaterials]
      setAllMaterials(combined)
    } catch (err) {
      console.error('Error loading materials:', err)
      setAllMaterials([...mockMaterials])
    }
  }, [isAuthorized])

  const pendingReports = mockReports.filter((r) => r.status === 'pending')
  // Only show student uploads that are pending verification
  const pendingVerification = allMaterials.filter(
    (m) => (m.status === 'Pending Verification' || m.status === 'pending') && 
           (m.uploaderRole === 'student' || !m.uploaderRole)
  )

  const showToastMessage = (message) => {
    setToastMessage(message)
    setShowToast(true)
    setTimeout(() => setShowToast(false), 3000)
  }

  const handleVerifyMaterial = (materialId) => {
    try {
      // Get uploaded materials
      const uploadedRaw = localStorage.getItem('uploadedMaterials')
      const uploaded = uploadedRaw ? JSON.parse(uploadedRaw) : []

      // Update the material in the uploaded list
      const updatedUploaded = uploaded.map((m) => 
        m.id === materialId ? { ...m, status: 'Verified' } : m
      )

      // Save updated list
      localStorage.setItem('uploadedMaterials', JSON.stringify(updatedUploaded))

      // Update UI
      setAllMaterials(prev =>
        prev.map(m =>
          m.id === materialId ? { ...m, status: 'Verified' } : m
        )
      )

      showToastMessage('✅ Material verified successfully!')
    } catch (err) {
      console.error('Error verifying material:', err)
      showToastMessage('❌ Error verifying material')
    }
  }

  const handleRejectMaterial = (materialId) => {
    try {
      // Get uploaded materials
      const uploadedRaw = localStorage.getItem('uploadedMaterials')
      const uploaded = uploadedRaw ? JSON.parse(uploadedRaw) : []

      // Update the material in the uploaded list
      const updatedUploaded = uploaded.map((m) => 
        m.id === materialId ? { ...m, status: 'Rejected' } : m
      )

      // Save updated list
      localStorage.setItem('uploadedMaterials', JSON.stringify(updatedUploaded))

      // Update UI
      setAllMaterials(prev =>
        prev.map(m =>
          m.id === materialId ? { ...m, status: 'Rejected' } : m
        )
      )

      showToastMessage('❌ Material rejected')
    } catch (err) {
      console.error('Error rejecting material:', err)
      showToastMessage('❌ Error rejecting material')
    }
  }

  return (
    <div className="space-y-6">
      {/* Access Control - Only Tutor/Admin can view */}
      {!isAuthorized && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <h2 className="text-lg font-semibold text-red-600">Access Denied</h2>
          </div>
          <p className="text-red-700 dark:text-red-200 mb-4">
            Only tutors and admins can access the moderation dashboard.
          </p>
          <Button 
            onClick={() => navigate('/dashboard')}
            className="bg-red-600 hover:bg-red-700"
          >
            Back to Dashboard
          </Button>
        </div>
      )}

      {isAuthorized && (
        <>
      {/* Toast notification */}
      {showToast && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-4 right-4 px-4 py-3 bg-blue-500 text-white rounded-lg z-50"
        >
          {toastMessage}
        </motion.div>
      )}

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">
          Moderation Dashboard
        </h1>
        <div className="flex gap-2">
          <Badge variant="danger" size="lg">
            {pendingReports.length} Reports Pending
          </Badge>
          <Badge variant="warning" size="lg">
            {pendingVerification.length} Verifications Pending
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('reports')}
            className={`
              whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm
              ${activeTab === 'reports' ? 'border-primary-500 text-primary-600 dark:text-primary-400' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
            `}
          >
            Reported Content
          </button>
          <button
            onClick={() => setActiveTab('verification')}
            className={`
              whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm
              ${activeTab === 'verification' ? 'border-primary-500 text-primary-600 dark:text-primary-400' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
            `}
          >
            Pending Verification
          </button>
        </nav>
      </div>

      {/* Content */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {activeTab === 'reports' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="overflow-x-auto"
          >
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Material
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Reporter
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {pendingReports.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center">
                      <p className="text-gray-500 dark:text-gray-400">No reported content pending review</p>
                    </td>
                  </tr>
                ) : (
                  pendingReports.map((report) => (
                    <tr key={report.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {report.materialTitle}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant="danger" className="capitalize">
                          {report.reason}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {report.reportedBy?.name || 'Unknown'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(report.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="ghost" className="text-green-600">
                            Keep
                          </Button>
                          <Button size="sm" variant="ghost" className="text-red-600">
                            Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </motion.div>
        )}

        {activeTab === 'verification' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="overflow-x-auto"
          >
            {pendingVerification.length === 0 ? (
              <div className="p-12 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400 text-lg font-medium">
                  ✅ All materials verified!
                </p>
                <p className="text-gray-500 dark:text-gray-500 text-sm mt-2">
                  No pending verifications at this time.
                </p>
              </div>
            ) : (
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Material
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Module
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Uploader
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {pendingVerification.map((material) => (
                    <tr key={material.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {material.title}
                        </div>
                        <div className="text-xs text-gray-500 capitalize">
                          {material.contentType}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {material.module}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {material.uploadedBy?.name || material.uploaderRole || 'Unknown'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {material.uploadDate || new Date(material.uploadedAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="success"
                            leftIcon={<CheckCircle className="h-4 w-4" />}
                            onClick={() => handleVerifyMaterial(material.id)}
                          >
                            Verify
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            leftIcon={<XCircle className="h-4 w-4" />}
                            onClick={() => handleRejectMaterial(material.id)}
                          >
                            Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </motion.div>
        )}
      </div>
        </>
      )}
    </div>
  )
}
