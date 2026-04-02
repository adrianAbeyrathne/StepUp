import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileText, X, Check, AlertCircle } from 'lucide-react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { ProgressBar } from '../ui/ProgressBar'
import { useAuth } from '../../context/AuthContext'
import { mockModules } from '../../data/mockData'
import { useFormValidation, FieldError, CharacterCounter, ValidatedField } from '../../hooks/useFormValidation.jsx'
import { showToast } from '../ui/Toast'
import { fileToDataUrl } from '../../utils/fileDownload'

export function UploadForm({ onSuccess, onCancel }) {
  // Safely read user from auth context
  const authContext = useAuth() || {}
  const user = authContext?.user || null
  const isStudent = user?.role === 'student'
  const [step, setStep] = useState(1)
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
    validateField,
    setFieldError,
    resetForm,
  } = useFormValidation(
    {
      title: '',
      description: '',
      module: '',
      year: '',
      topic: '',
      contentType: '',
      file: null,
    },
    async (formData) => {
      setIsUploading(true)
      try {
        // Simulate upload
        for (let i = 0; i <= 100; i += 10) {
          setUploadProgress(i)
          await new Promise((r) => setTimeout(r, 200))
        }
        showToast('Material uploaded successfully! Pending verification.', 'success')
        resetForm()
        setStep(1)
        setUploadProgress(0)
        onSuccess()
      } catch (error) {
        showToast('Upload failed. Please try again.', 'error')
      } finally {
        setIsUploading(false)
      }
    },
    null,
    isStudent
  )

  // Validate file whenever it changes (fixes closure issue with handleBlur)
  useEffect(() => {
    if (values.file) {
      // File was selected - validate it directly
      const fileError = validateField('file', values.file)
      // Update both local error state and form hook error state
      setError(fileError || null)
      setFieldError('file', fileError || '')
    }
  }, [values.file, validateField, setFieldError])

  const contentTypes = isStudent
    ? [
        { value: '', label: 'Select a content type...' },
        { value: 'notes', label: 'Lecture Notes' },
        { value: 'summaries', label: 'Summaries' },
      ]
    : [
        { value: '', label: 'Select a content type...' },
        { value: 'notes', label: 'Lecture Notes' },
        { value: 'past-papers', label: 'Past Papers' },
        { value: 'recordings', label: 'Recordings' },
        { value: 'summaries', label: 'Summaries' },
      ]

  // Check if user can proceed to next step based on step requirements
  const canProceedToStep2 =
    !errors.title &&
    !errors.description &&
    !errors.module &&
    !errors.year &&
    !errors.topic &&
    !errors.contentType &&
    values.title &&
    values.description &&
    values.module &&
    values.year &&
    values.topic &&
    values.contentType

  const canProceedToStep3 = !errors.file && values.file

  const handleFileDrop = (e) => {
    try {
      e.preventDefault()
      setError(null)
      if (!e || !e.dataTransfer || !e.dataTransfer.files) {
        return
      }
      const files = e.dataTransfer.files
      if (!files || files.length === 0) {
        setError('No file selected')
        return
      }
      const file = files[0]
      if (file) {
        // Just set the file - validation happens in useEffect
        handleChange('file', file)
      }
    } catch (err) {
      console.error('Error in file drop:', err)
      setError('Failed to process dropped file')
    }
  }

  const handleFileSelect = (e) => {
    try {
      setError(null)
      const file = e.target?.files?.[0]
      if (file) {
        // Just set the file - validation happens in useEffect
        handleChange('file', file)
      }
    } catch (err) {
      console.error('Error selecting file:', err)
      setError('Failed to select file. Please try again.')
    }
  }

  const handleSubmitClick = async () => {
    try {
      setError(null)
      
      // Safe read of all form values with fallbacks
      const safeTitle = (values.title || '').trim()
      const safeDescription = (values.description || '').trim()
      const safeModule = (values.module || '').trim()
      const safeYear = (values.year || '').trim()
      const safeTopic = (values.topic || '').trim()
      const safeContentType = (values.contentType || '').trim()
      const safeFile = values.file || null
      
      // Validate all fields
      const isValid = validateAllFields()
      if (!isValid) {
        showToast('Please fill all required fields correctly', 'error')
        return
      }

      // Validate file exists and has proper structure
      if (!safeFile || typeof safeFile !== 'object' || !safeFile.name) {
        showToast('Please select a file to upload', 'error')
        setError('Please select a file to upload')
        return
      }

      // Validate file name is a valid string
      if (typeof safeFile.name !== 'string' || (safeFile.name || '').length === 0) {
        showToast('Invalid file name', 'error')
        setError('Invalid file name')
        return
      }

      setIsUploading(true)

      try {
        // Simulate upload progress
        for (let i = 0; i <= 100; i += 10) {
          setUploadProgress(i)
          await new Promise((r) => setTimeout(r, 200))
        }

        // Safely get current user from localStorage
        let currentUser = { fullName: 'Unknown User', role: 'student' }
        try {
          const storedUser = localStorage.getItem('currentUser')
          if (storedUser && typeof storedUser === 'string') {
            const parsed = JSON.parse(storedUser)
            if (parsed && typeof parsed === 'object' && parsed.fullName) {
              currentUser = parsed
            }
          }
        } catch (parseError) {
          console.error('Error parsing currentUser:', parseError)
          // Use default user if parsing fails
        }

        // Determine status based on role
        // Tutor/Admin uploads are auto-verified, student uploads need verification
        const isTutorOrAdmin = currentUser.role === 'tutor' || currentUser.role === 'admin'
        const materialStatus = isTutorOrAdmin ? 'Verified' : 'Pending Verification'

        // Convert file to base64 for storage
        let fileDataUrl = null
        try {
          fileDataUrl = await fileToDataUrl(safeFile)
        } catch (fileError) {
          console.error('Error converting file:', fileError)
          showToast('File is too large to store. Please use a smaller file (max 5MB).', 'error')
          setIsUploading(false)
          return
        }

        // Build material object with all required fields
        const newMaterial = {
          id: Date.now().toString(),
          title: safeTitle || 'Untitled',
          description: safeDescription || '',
          module: safeModule || '',
          year: safeYear || '',
          topic: safeTopic || '',
          contentType: safeContentType || 'notes',
          fileName: (safeFile.name || 'file') || 'Unknown File',
          fileSize: (safeFile && typeof safeFile.size === 'number' && safeFile.size > 0)
            ? ((safeFile.size / 1024 / 1024).toFixed(2) + ' MB')
            : '0 MB',
          uploadedBy: (currentUser && currentUser.fullName) || 'Unknown User',
          uploaderRole: (currentUser && currentUser.role) || 'student',
          status: materialStatus,
          uploadDate: new Date().toLocaleDateString('en-GB'),
          version: 1,
          downloadCount: 0,
        }

        // Save to localStorage safely
        try {
          let existingMaterials = []
          try {
            const stored = localStorage.getItem('uploadedMaterials')
            if (stored && typeof stored === 'string') {
              const parsed = JSON.parse(stored)
              if (Array.isArray(parsed)) {
                existingMaterials = parsed
              }
            }
          } catch (parseErr) {
            console.error('Error parsing uploadedMaterials:', parseErr)
            existingMaterials = []
          }
          
          if (!Array.isArray(existingMaterials)) {
            existingMaterials = []
          }

          existingMaterials.unshift(newMaterial)
          localStorage.setItem(
            'uploadedMaterials',
            JSON.stringify(existingMaterials)
          )

          // Store the actual file blob separately in localStorage with material ID as key
          try {
            localStorage.setItem(`fileData_${newMaterial.id}`, fileDataUrl)
          } catch (fileStorageError) {
            console.error('Error storing file data:', fileStorageError)
            // If file storage fails, remove the material metadata too
            existingMaterials = existingMaterials.filter(m => m.id !== newMaterial.id)
            localStorage.setItem('uploadedMaterials', JSON.stringify(existingMaterials))
            showToast('File is too large to store. Please use a smaller file.', 'error')
            setIsUploading(false)
            return
          }
        } catch (storageError) {
          console.error('Error saving to localStorage:', storageError)
          showToast('Failed to save material. Try again.', 'error')
          setIsUploading(false)
          setError('Failed to save material to storage')
          return
        }

        // Success!
        const successMessage = isTutorOrAdmin 
          ? '✅ Material uploaded and automatically verified!' 
          : '⏳ Material uploaded! Pending verification by tutor/admin.'
        showToast(successMessage, 'success')
        resetForm()
        setStep(1)
        setUploadProgress(0)
        setError(null)
        
        // Call onSuccess callback if provided with type checking
        if (typeof onSuccess === 'function') {
          try {
            onSuccess()
          } catch (callbackErr) {
            console.error('Error in onSuccess callback:', callbackErr)
          }
        }
      } catch (uploadError) {
        console.error('Upload error:', uploadError)
        const errorMsg = (uploadError && uploadError.message) || 'Failed to upload material'
        setError(errorMsg)
        showToast(errorMsg, 'error')
      } finally {
        setIsUploading(false)
      }
    } catch (err) {
      console.error('Unexpected error in handleSubmitClick:', err)
      const errorMsg = (err && err.message) || 'Something went wrong'
      setError(errorMsg)
      showToast(errorMsg, 'error')
      setIsUploading(false)
    }
  }

  const steps = [
    {
      number: 1,
      title: 'Basic Info',
    },
    {
      number: 2,
      title: 'Upload File',
    },
    {
      number: 3,
      title: 'Review',
    },
  ]

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        {steps.map((s, i) => (
          <div key={s.number} className="flex items-center">
            <div
              className={`
              flex items-center justify-center w-8 h-8 rounded-full font-semibold text-sm
              ${step >= s.number ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500 dark:bg-gray-700'}
            `}
            >
              {step > s.number ? <Check className="h-5 w-5" /> : s.number}
            </div>
            <span
              className={`ml-2 text-sm font-medium ${step >= s.number ? 'text-primary-600' : 'text-gray-500'}`}
            >
              {s.title}
            </span>
            {i < steps.length - 1 && (
              <div
                className={`w-12 h-0.5 mx-4 ${step > s.number ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
              />
            )}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{
              opacity: 0,
              x: 20,
            }}
            animate={{
              opacity: 1,
              x: 0,
            }}
            exit={{
              opacity: 0,
              x: -20,
            }}
            className="space-y-6"
          >
            <div>
              <Input
                label="Material Title"
                placeholder="e.g., Week 5 - Data Structures Notes"
                value={values.title}
                onChange={(e) => handleChange('title', e.target.value)}
                onBlur={() => handleBlur('title')}
                className={`${
                  touched.title && errors.title
                    ? 'border-red-500'
                    : touched.title && !errors.title
                      ? 'border-emerald-500'
                      : ''
                }`}
              />
              {touched.title && errors.title && <FieldError error={errors.title} touched={true} />}
              {touched.title && !errors.title && (
                <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Check className="h-4 w-4" /> Looks good!
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                rows={4}
                className={`block w-full rounded-lg border ${
                  touched.description && errors.description
                    ? 'border-red-500'
                    : touched.description && !errors.description
                      ? 'border-emerald-500'
                      : 'border-gray-300 dark:border-gray-700'
                } bg-white dark:bg-gray-800 p-3 text-sm focus:ring-2 focus:ring-primary-500`}
                placeholder="Describe what this material covers..."
                value={values.description}
                onChange={(e) => handleChange('description', e.target.value)}
                onBlur={() => handleBlur('description')}
              />
              {charCounts.description && (
                <CharacterCounter
                  current={charCounts.description.current}
                  max={charCounts.description.max}
                />
              )}
              {touched.description && errors.description && (
                <FieldError error={errors.description} touched={true} />
              )}
              {touched.description && !errors.description && (
                <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Check className="h-4 w-4" /> Looks good!
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Select
                  label="Module"
                  options={[
                    { value: '', label: 'Select module...' },
                    ...mockModules.map((m) => ({
                      value: m.code,
                      label: m.name,
                    })),
                  ]}
                  value={values.module}
                  onChange={(e) => handleChange('module', e.target.value)}
                  onBlur={() => handleBlur('module')}
                  className={`${
                    touched.module && errors.module
                      ? 'border-red-500'
                      : touched.module && !errors.module
                        ? 'border-emerald-500'
                        : ''
                  }`}
                />
                {touched.module && errors.module && <FieldError error={errors.module} touched={true} />}
              </div>
              <div>
                <Select
                  label="Year"
                  options={[
                    { value: '', label: 'Select year...' },
                    { value: '1st Year', label: '1st Year' },
                    { value: '2nd Year', label: '2nd Year' },
                    { value: '3rd Year', label: '3rd Year' },
                    { value: '4th Year', label: '4th Year' },
                  ]}
                  value={values.year}
                  onChange={(e) => handleChange('year', e.target.value)}
                  onBlur={() => handleBlur('year')}
                  className={`${
                    touched.year && errors.year
                      ? 'border-red-500'
                      : touched.year && !errors.year
                        ? 'border-emerald-500'
                        : ''
                  }`}
                />
                {touched.year && errors.year && <FieldError error={errors.year} touched={true} />}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Input
                  label="Topic"
                  placeholder="e.g., Arrays & Linked Lists"
                  value={values.topic}
                  onChange={(e) => handleChange('topic', e.target.value)}
                  onBlur={() => handleBlur('topic')}
                  className={`${
                    touched.topic && errors.topic
                      ? 'border-red-500'
                      : touched.topic && !errors.topic
                        ? 'border-emerald-500'
                        : ''
                  }`}
                />
                {touched.topic && errors.topic && <FieldError error={errors.topic} touched={true} />}
              </div>
              <div>
                <Select
                  label="Content Type"
                  options={contentTypes}
                  value={values.contentType}
                  onChange={(e) => handleChange('contentType', e.target.value)}
                  onBlur={() => handleBlur('contentType')}
                  className={`${
                    touched.contentType && errors.contentType
                      ? 'border-red-500'
                      : touched.contentType && !errors.contentType
                        ? 'border-emerald-500'
                        : ''
                  }`}
                />
                {touched.contentType && errors.contentType && (
                  <FieldError error={errors.contentType} touched={true} />
                )}
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button onClick={() => setStep(2)} disabled={!canProceedToStep2}>
                Next Step
              </Button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="step2"
            initial={{
              opacity: 0,
              x: 20,
            }}
            animate={{
              opacity: 1,
              x: 0,
            }}
            exit={{
              opacity: 0,
              x: -20,
            }}
            className="space-y-6"
          >
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleFileDrop}
              className={`border-2 border-dashed rounded-xl p-12 text-center hover:border-primary-500 transition-colors ${
                errors.file && touched.file
                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                  : values.file && !errors.file
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                    : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50'
              }`}
            >
              <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
                <Upload className="h-full w-full" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Drag and drop your file here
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

            {errors.file && touched.file && <FieldError error={errors.file} touched={true} />}

            {values.file && (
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
                      {values.file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {(values.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleChange('file', null)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </motion.div>
            )}

            <div className="flex justify-between pt-4">
              <Button variant="secondary" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={() => setStep(3)} disabled={!canProceedToStep3}>
                Next Step
              </Button>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div
            key="step3"
            initial={{
              opacity: 0,
              x: 20,
            }}
            animate={{
              opacity: 1,
              x: 0,
            }}
            exit={{
              opacity: 0,
              x: -20,
            }}
            className="space-y-6"
          >
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="p-6 space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b border-gray-100 dark:border-gray-700 pb-4">
                  Review Details
                </h3>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Title</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                      {values.title}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Module</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                      {values.module}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Year</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                      {values.year}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Topic</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                      {values.topic}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Content Type</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white capitalize">
                      {values.contentType}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">File</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                      {values.file?.name}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {isUploading && (
              <div className="space-y-2">
                <ProgressBar
                  value={uploadProgress}
                  label="Uploading..."
                  showValue
                />
              </div>
            )}

            <div className="flex justify-between pt-4">
              <Button
                variant="secondary"
                onClick={() => setStep(2)}
                disabled={isUploading}
              >
                Back
              </Button>
              <Button onClick={handleSubmitClick} isLoading={isUploading}>
                Submit for Verification
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
