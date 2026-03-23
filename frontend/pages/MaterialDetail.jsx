import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Download,
  Share2,
  Flag,
  Star,
  FileText,
  ShieldCheck,
  Clock,
  ThumbsUp,
} from 'lucide-react'
import { mockMaterials, mockVersions } from '../data/mockData'
import { StatusBadge } from '../components/materials/StatusBadge'
import { VersionTimeline } from '../components/materials/VersionTimeline'
import { ReportModal } from '../components/materials/ReportModal'
import { Button } from '../components/ui/Button'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../context/AuthContext'

export function MaterialDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin, isTutor, isRep, user } = useAuth()
  const [isReportModalOpen, setIsReportModalOpen] = useState(false)

  // Get material from localStorage first, then mock materials
  const getMaterial = () => {
    if (!id) return null
    
    try {
      // Try uploaded materials from localStorage
      const uploadedMaterials = JSON.parse(localStorage.getItem('uploadedMaterials') || '[]')
      const uploaded = uploadedMaterials.find(m => m.id === id)
      if (uploaded) return uploaded
    } catch (e) {
      console.error('Error reading uploaded materials:', e)
    }

    // Fall back to mock materials
    const mockMaterial = mockMaterials.find((m) => m.id === id)
    return mockMaterial || null
  }

  const material = getMaterial()
  
  if (!material) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Material Not Found
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            The material you're looking for doesn't exist or has been removed.
          </p>
          <Button onClick={() => navigate('/materials')}>
            Back to Materials Library
          </Button>
        </div>
      </div>
    )
  }

  const versions = mockVersions.filter((v) => v.materialId === material.id)
  const canVerify = isAdmin || isTutor || isRep

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Button
        variant="ghost"
        leftIcon={<ArrowLeft className="h-4 w-4" />}
        onClick={() => navigate(-1)}
      >
        Back to Library
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <StatusBadge status={material.status} />
                    <span className="text-sm text-gray-500">
                      {material.module}
                    </span>
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">
                    {material.title}
                  </h1>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Share2 className="h-4 w-4" />}
                  >
                    Share
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setIsReportModalOpen(true)}
                  >
                    <Flag className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Preview Area */}
            <div className="aspect-video bg-gray-100 dark:bg-gray-900 flex flex-col items-center justify-center border-b border-gray-200 dark:border-gray-700">
              <FileText className="h-16 w-16 text-gray-400 mb-4" />
              <p className="text-gray-500 mb-4">
                Preview not available for this file type
              </p>
              <Button leftIcon={<Download className="h-4 w-4" />}>
                Download File ({material.fileSize})
              </Button>
            </div>

            {/* Description & Tags */}
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Description
                </h3>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  {material.description}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                  Tags
                </h3>
                <div className="flex flex-wrap gap-2">
                  {material.tags.map((tag) => (
                    <Badge key={tag} variant="default">
                      #{tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Rating Section */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Ratings & Reviews
            </h3>
            <div className="flex items-center gap-4 mb-6">
              <div className="text-4xl font-bold text-gray-900 dark:text-white">
                {material.rating}
              </div>
              <div className="flex flex-col">
                <div className="flex text-yellow-400">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-5 w-5 ${star <= Math.round(material.rating) ? 'fill-current' : 'text-gray-300 dark:text-gray-600'}`}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-500">
                  {material.ratingCount} ratings
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <span className="text-sm text-gray-500">Rate this material:</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    className="text-gray-300 hover:text-yellow-400 transition-colors"
                  >
                    <Star className="h-5 w-5" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Uploader Info */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-4">
              Uploaded By
            </h3>
            <div className="flex items-center gap-3 mb-4">
              <Avatar
                name={material.uploadedBy.name}
                src={material.uploadedBy.avatar}
                size="md"
              />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  {material.uploadedBy.name}
                </p>
                <div className="flex items-center gap-1 text-xs text-green-600">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Trust Score: {material.uploadedBy.trustScore}</span>
                </div>
              </div>
            </div>
            <Button variant="secondary" className="w-full" size="sm">
              View Profile
            </Button>
          </div>

          {/* Verification Actions (Admin/Tutor/Rep only) */}
          {canVerify && material.status === 'pending' && (
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800 p-6">
              <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
                Verification Required
              </h3>
              <p className="text-sm text-blue-700 dark:text-blue-300 mb-4">
                This material is pending verification. Please review the
                content.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="success" size="sm">
                  Verify
                </Button>
                <Button variant="danger" size="sm">
                  Reject
                </Button>
              </div>
            </div>
          )}

          {/* Version History */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
              Version History
            </h3>
            <VersionTimeline
              versions={
                versions.length > 0
                  ? versions
                  : [
                      {
                        id: 'v1',
                        materialId: material.id,
                        version: 1,
                        uploadedAt: material.uploadedAt,
                        uploadedBy: material.uploadedBy,
                        changelog: 'Initial upload',
                        fileUrl: material.fileUrl,
                        fileSize: material.fileSize,
                      },
                    ]
              }
              currentVersion={material.currentVersion}
              materialId={material.id}
            />
          </div>
        </div>
      </div>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        materialId={material.id}
        materialTitle={material.title}
      />
    </div>
  )
}
