import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileText, X, Check, AlertCircle } from 'lucide-react'
import { Button } from '../ui/Button'
import { ProgressBar } from '../ui/ProgressBar'
import { useFormValidation, FieldError, CharacterCounter } from '../../hooks/useFormValidation.jsx'
import { showToast } from '../ui/Toast'
import { addNotificationToUsers } from '../../utils/notificationHelper'

export function NewVersionUploadForm({ materialId, materialTitle, onSuccess, onCancel }) {
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState(null)

  const {
    values,
    errors,
    touched,
    charCounts,
    handleChange,
    handleBlur,
    validateAllFields,
    resetForm,
  } = useFormValidation(
    {
      newVersionFile: null,
      changelog: '',
    },
    async (formData) => {
      setIsUploading(true)
      try {
        // Simulate upload
        for (let i = 0; i <= 100; i += 10) {
          setUploadProgress(i)
          await new Promise((r) => setTimeout(r, 200))
        }
        showToast('New version uploaded successfully! Pending verification.', 'success')
        resetForm()
        setUploadProgress(0)
        onSuccess?.()
      } catch (error) {
        showToast('Failed to upload version. Please try again.', 'error')
      } finally {
        setIsUploading(false)
      }
    }
  )

  const handleFileDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) {
      handleChange('newVersionFile', file)
      handleBlur('newVersionFile')
    }
  }

  const handleFileSelect = (e) => {
    try {
      const file = e.target?.files?.[0]
      if (file) {
        handleChange('newVersionFile', file)
        // Immediately mark as touched and validate
        handleBlur('newVersionFile')
      }
    } catch (err) {
      console.error('Error selecting file:', err)
      setError('Failed to select file. Please try again.')
    }
  }

  const canProceedToSubmit =
    values.newVersionFile &&
    !errors.newVersionFile &&
    (values.changelog?.trim?.() || '') !== '' &&
    !errors.changelog

  const handleFormSubmit = async (e) => {
    try {
      e?.preventDefault?.()
      setError(null)

      // Validate all fields
      const isValid = validateAllFields()
      if (!isValid) {
        showToast('Please fill all required fields correctly', 'error')
        return
      }

      // Validate file exists
      if (!values.newVersionFile || !values.newVersionFile?.name) {
        setError('Please select a file to upload')
        showToast('Please select a file to upload', 'error')
        return
      }

      // Validate changelog
      const changelogText = (values.changelog || '').trim()
      if (!changelogText) {
        setError('Please describe the changes')
        showToast('Please describe the changes in this version', 'error')
        return
      }

      setIsUploading(true)
      
      try {
        // Simulate upload
        for (let i = 0; i <= 100; i += 10) {
          setUploadProgress(i)
          await new Promise((r) => setTimeout(r, 200))
        }

        // Save version to localStorage
        try {
          const versions = JSON.parse(localStorage.getItem('materialVersions') || '[]') || []
          const newVersion = {
            id: Date.now().toString(),
            materialId: materialId || 'unknown',
            version: (versions.filter(v => v.materialId === materialId).length || 0) + 2,
            uploadedAt: new Date().toLocaleDateString('en-GB'),
            changelog: changelogText,
            fileName: values.newVersionFile.name,
            fileSize: (values.newVersionFile.size / 1024 / 1024).toFixed(2) + ' MB',
          }

          versions.push(newVersion)
          localStorage.setItem('materialVersions', JSON.stringify(versions))

          const subscriberIds = (() => {
            try {
              const parsed = JSON.parse(localStorage.getItem('materialDownloadUsers') || '{}')
              const map = parsed && typeof parsed === 'object' ? parsed : {}
              return Array.isArray(map[materialId]) ? map[materialId] : []
            } catch {
              return []
            }
          })()
          addNotificationToUsers(
            subscriberIds,
            'Material Updated',
            `'${materialTitle}' has been updated to Version ${newVersion.version}. Check out what's new.`,
            'new_version',
            `/library/${materialId}`,
          )
        } catch (storageError) {
          console.error('Storage error:', storageError)
        }

        showToast('New version uploaded successfully! Pending verification.', 'success')
        resetForm()
        setUploadProgress(0)
        
        if (typeof onSuccess === 'function') {
          onSuccess?.()
        }
      } catch (uploadError) {
        console.error('Upload error:', uploadError)
        setError('Failed to upload version. Please try again.')
        showToast('Failed to upload version. Please try again.', 'error')
      } finally {
        setIsUploading(false)
      }
    } catch (err) {
      console.error('Unexpected error in handleFormSubmit:', err)
      setError('Something went wrong. Please try again.')
      showToast('Something went wrong. Please try again.', 'error')
      setIsUploading(false)
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
          Upload New Version
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Uploading new version for: <span className="font-medium">{materialTitle}</span>
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <AnimatePresence mode="wait">
          {!isUploading && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleFileDrop}
                  className={`border-2 border-dashed rounded-xl p-12 text-center hover:border-primary-500 transition-colors ${
                    errors.newVersionFile && touched.newVersionFile
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                      : values.newVersionFile && !errors.newVersionFile
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                        : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50'
                  }`}
                >
                  <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
                    <Upload className="h-full w-full" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    Drag and drop your updated file here
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    PDF, DOCX, PPTX, MP4, PNG, JPG up to 10MB
                  </p>
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  <label
                    htmlFor="file-upload"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-primary-700 bg-primary-100 hover:bg-primary-200 cursor-pointer"
                  >
                    Browse Files
                  </label>
                </div>

                {errors.newVersionFile && touched.newVersionFile && (
                  <FieldError error={errors.newVersionFile} touched={true} />
                )}
              </div>

              {values.newVersionFile && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                      <FileText className="h-6 w-6 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {values.newVersionFile.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {(values.newVersionFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleChange('newVersionFile', null)}
                    className="text-gray-400 hover:text-red-500"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </motion.div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  What Changed?
                </label>
                <textarea
                  rows={4}
                  className={`block w-full rounded-lg border bg-white dark:bg-gray-800 p-3 text-sm focus:ring-2 focus:ring-primary-500 ${
                    touched.changelog && errors.changelog
                      ? 'border-red-500 dark:border-red-500'
                      : touched.changelog && !errors.changelog
                        ? 'border-emerald-500 dark:border-emerald-500'
                        : 'border-gray-300 dark:border-gray-700'
                  }`}
                  placeholder="Describe the changes in this version..."
                  value={values.changelog}
                  onChange={(e) => handleChange('changelog', e.target.value)}
                  onBlur={() => handleBlur('changelog')}
                />
                {charCounts.changelog && (
                  <CharacterCounter
                    current={charCounts.changelog.current}
                    max={charCounts.changelog.max}
                  />
                )}
                {touched.changelog && errors.changelog && (
                  <FieldError error={errors.changelog} touched={true} />
                )}
                {touched.changelog && !errors.changelog && (
                  <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Check className="h-4 w-4" /> Looks good!
                  </p>
                )}
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  onClick={handleFormSubmit}
                  disabled={!canProceedToSubmit}
                  isLoading={isUploading}
                >
                  Submit for Verification
                </Button>
              </div>
            </motion.div>
          )}

          {isUploading && (
            <motion.div
              key="uploading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              <ProgressBar
                value={uploadProgress}
                label="Uploading your new version..."
                showValue
              />
              <p className="text-center text-sm text-gray-500 dark:text-gray-400">
                Please wait while we process your file
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
