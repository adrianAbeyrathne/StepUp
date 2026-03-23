/**
 * useFormValidation.jsx
 * Custom hook for comprehensive form validation with real-time and submit validation
 * Provides error messages, field validation state, and submission handling
 */

import { useState, useCallback } from 'react'

export function useFormValidation(initialValues, onSubmit, validationRules = null, isStudentRole = false) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [charCounts, setCharCounts] = useState({})

  // Get field validation rules
  const getFieldValidation = useCallback((fieldName, value) => {
    // Allow custom validation rules to override defaults
    if (validationRules && validationRules[fieldName]) {
      return validationRules[fieldName]
    }

    const validations = {
      // Material Upload validations
      title: {
        required: true,
        minLength: 5,
        maxLength: 100,
        errorMessage: 'Title must be between 5 and 100 characters',
      },
      description: {
        required: true,
        maxLength: 500,
        errorMessage: 'Please enter a description',
      },
      module: {
        required: true,
        minLength: 2,
        errorMessage: 'Please select or enter the module',
      },
      year: {
        required: true,
        errorMessage: 'Please select the academic year',
      },
      topic: {
        required: true,
        minLength: 3,
        errorMessage: 'Topic must be at least 3 characters',
      },
      contentType: {
        required: true,
        errorMessage: 'Please select a content type',
        checkStudentRole: true, // Will validate student role restrictions
      },
      file: {
        required: true,
        isFile: true,
        allowedTypes: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'mp4', 'png', 'jpg', 'jpeg'],
        maxSize: 10 * 1024 * 1024, // 10MB
        errorMessage: 'Please upload a valid file (max 10MB)',
      },

      // Classroom validations
      name: {
        required: true,
        minLength: 3,
        maxLength: 60,
        noSpecialChars: true,
        errorMessage: 'Classroom name must be between 3 and 60 characters',
      },
      classroomDescription: {
        required: true,
        maxLength: 300,
        errorMessage: 'Please enter a description',
      },
      classroomModule: {
        required: true,
        minLength: 3,
        errorMessage: 'Module must be at least 3 characters',
      },
      privacy: {
        required: true,
        errorMessage: 'Please select a privacy setting',
      },
      tags: {
        required: false,
        minTags: 0,
        maxTags: 5,
        minTagLength: 2,
        maxTagLength: 20,
        requiresHashtag: true,
        errorMessage: 'Tags must start with # (e.g. #Revision)',
      },

      // Report validations
      reason: {
        required: true,
        errorMessage: 'Please select a reason for reporting',
      },
      comments: {
        minLength: 10,
        maxLength: 300,
        conditionalRequired: true,
        errorMessage: 'Comments must be at least 10 characters if provided',
      },

      // Version upload validations
      changelog: {
        required: true,
        minLength: 0,  // No minimum length restriction initially
        maxLength: 300,
        errorMessage: 'Please describe the changes (max 300 characters)',
      },
      newVersionFile: {
        required: true,
        isFile: true,
        allowedTypes: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'mp4', 'png', 'jpg', 'jpeg'],
        maxSize: 10 * 1024 * 1024,
        errorMessage: 'Please upload a valid file (max 10MB)',
      },
    }

    return validations[fieldName] || {}
  }, [validationRules])

  // Validate a single field
  const validateField = useCallback(
    (fieldName, value, allValues = values) => {
      const validation = getFieldValidation(fieldName, value)
      let error = ''

      // Check required
      if (validation.required) {
        if (fieldName === 'tags' && Array.isArray(value)) {
          const safeValue = Array.isArray(value) ? value : []
          if (safeValue.length < (validation.minTags || 1)) {
            error = 'Please add at least 1 tag'
          }
        } else if (fieldName === 'file' || fieldName === 'newVersionFile') {
          if (!value) {
            error = 'File is required'
          }
        } else if (!value || (typeof value === 'string' ? value.trim() === '' : String(value).trim() === '')) {
          error = validation.errorMessage || `${fieldName} is required`
        }
      }

      // Check conditional required (comments optional unless filled)
      if (validation.conditionalRequired && value) {
        const safeValue = typeof value === 'string' ? value : (value ? String(value) : '')
        const trimmedValue = safeValue.trim()
        if (trimmedValue !== '') {
          const minLen = validation.minLength || 0
          if ((trimmedValue.length || 0) < minLen) {
            error = validation.errorMessage
          }
        }
      }

      // Check length for strings
      if (!error && value && typeof value === 'string') {
        const trimmedValue = value.trim()
        
        // For description fields, only check maxLength, not minLength
        const isDescriptionField = fieldName === 'description' || fieldName === 'classroomDescription'
        
        if (!isDescriptionField && validation.minLength && (trimmedValue.length || 0) < (validation.minLength || 0)) {
          error = validation.errorMessage || `Minimum ${validation.minLength} characters required`
        }
        if (validation.maxLength && (trimmedValue.length || 0) > (validation.maxLength || 0)) {
          error = validation.errorMessage || `Maximum ${validation.maxLength} characters allowed`
        }

        // Update character count for textarea
        if (validation.maxLength) {
          setCharCounts(prev => ({
            ...prev,
            [fieldName]: {
              current: trimmedValue.length || 0,
              max: validation.maxLength,
            },
          }))
        }
      }

      // Check file type and size
      if (!error && validation.isFile && value) {
        const fileName = value.name || ''
        const fileExtension = fileName.split('.').pop().toLowerCase()
        const fileSize = value.size || 0

        if (!validation.allowedTypes.includes(fileExtension)) {
          error = 'Only PDF, Word, PowerPoint, image, and video files are allowed'
        } else if (fileSize > validation.maxSize) {
          error = 'File size must be under 10MB'
        }
      }

      // Check student role restrictions on content type
      if (!error && validation.checkStudentRole && isStudentRole && value) {
        const studentAllowedTypes = ['notes', 'summaries']
        if (!studentAllowedTypes.includes(value)) {
          error = 'Students can only upload Notes and Summaries'
        }
      }

      // Check for special characters in classroom name
      if (!error && validation.noSpecialChars && value) {
        const hasInvalidChars = /[^a-zA-Z0-9\s\-]/.test(value)
        if (hasInvalidChars) {
          error = 'Only letters, numbers, spaces, and hyphens are allowed'
        }
      }

      // Check tags validation
      if (!error && fieldName === 'tags' && Array.isArray(value) && value.length > 0) {
        // Check for duplicates (case-insensitive, comparing without #)
        const uniqueTags = new Set(
          value
            .filter(t => typeof t === 'string')
            .map(t => (t || '').toLowerCase().replace(/^#+/, ''))
        )
        if (uniqueTags.size !== value.length) {
          error = 'Duplicate tags are not allowed'
        }

        // Check tag length and hashtag requirement
        if (!error) {
          for (const tag of value) {
            if (typeof tag !== 'string') {
              error = 'Invalid tag format'
              break
            }
            
            const safeTag = tag || ''
            
            // Check if tag starts with #
            if (!safeTag.startsWith('#')) {
              error = 'Tags must start with # (e.g. #Revision)'
              break
            }
            
            // Store the tag name without the # for length validation
            const tagName = safeTag.length > 1 ? safeTag.substring(1) : ''
            if ((tagName || '').length === 0) {
              error = 'Please enter a tag name after #'
              break
            }
            if ((tagName || '').length < (validation.minTagLength || 2)) {
              error = 'Each tag must be at least 2 characters after the #'
              break
            }
            if ((tagName || '').length > (validation.maxTagLength || 20)) {
              error = 'Each tag must be at most 20 characters after the #'
              break
            }
          }
        }

        // Check max tags
        if (!error && value.length > (validation.maxTags || 5)) {
          error = 'Maximum 5 tags allowed'
        }
      }

      return error
    },
    [values, getFieldValidation, isStudentRole],
  )

  // Handle field change (real-time validation)
  const handleChange = useCallback(
    (fieldName, value) => {
      setValues(prev => ({
        ...prev,
        [fieldName]: value,
      }))

      // Real-time validation on change
      if (touched[fieldName]) {
        const error = validateField(fieldName, value, { ...values, [fieldName]: value })
        setErrors(prev => ({
          ...prev,
          [fieldName]: error,
        }))
      }
    },
    [touched, validateField, values],
  )

  // Handle field blur (validate when leaving field)
  const handleBlur = useCallback(
    (fieldName) => {
      setTouched(prev => ({
        ...prev,
        [fieldName]: true,
      }))

      const error = validateField(fieldName, values[fieldName])
      setErrors(prev => ({
        ...prev,
        [fieldName]: error,
      }))
    },
    [validateField, values],
  )

  // Validate all fields
  const validateAllFields = useCallback(() => {
    const newErrors = {}
    const newTouched = {}

    Object.keys(values).forEach(fieldName => {
      newTouched[fieldName] = true
      const error = validateField(fieldName, values[fieldName])
      if (error) {
        newErrors[fieldName] = error
      }
    })

    setErrors(newErrors)
    setTouched(newTouched)
    return Object.keys(newErrors).length === 0
  }, [values, validateField])

  // Handle form submit
  const handleSubmit = useCallback(
    async (e) => {
      if (e?.preventDefault) {
        e.preventDefault()
      }

      // Validate all fields first
      if (!validateAllFields()) {
        return
      }

      setIsSubmitting(true)
      try {
        await onSubmit(values)
      } catch (error) {
        console.error('Form submission error:', error)
      } finally {
        setIsSubmitting(false)
      }
    },
    [validateAllFields, values, onSubmit],
  )

  // Reset form
  const resetForm = useCallback(() => {
    setValues(initialValues)
    setErrors({})
    setTouched({})
    setCharCounts({})
  }, [initialValues])

  // Set field error manually
  const setFieldError = useCallback((fieldName, error) => {
    setErrors(prev => ({
      ...prev,
      [fieldName]: error,
    }))
  }, [])

  // Check if form is valid
  const isFormValid = Object.keys(errors).length === 0 && 
    Object.values(values).some(v => {
      if (v === '' || v === null || v === undefined) return false
      if (Array.isArray(v)) return (v || []).length > 0
      return true
    })

  return {
    values,
    setValues,
    errors,
    touched,
    isSubmitting,
    charCounts,
    handleChange,
    handleBlur,
    handleSubmit,
    resetForm,
    setFieldError,
    validateField,
    validateAllFields,
    isFormValid,
  }
}

// Helper component to display error messages
export function FieldError({ error, touched }) {
  if (!touched || !error) return null
  return (
    <p className="mt-1 text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
      <span className="inline-block">●</span> {error}
    </p>
  )
}

// Helper component to display character counter
export function CharacterCounter({ current, max, className = '' }) {
  const percentage = (current / max) * 100
  const isNearLimit = percentage > 80
  
  return (
    <div className={className}>
      <div className="flex justify-between items-center mt-1">
        <span className={`text-xs ${isNearLimit ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'}`}>
          {current}/{max} characters
        </span>
        {isNearLimit && (
          <span className="text-xs text-amber-600 dark:text-amber-400">⚠ Approaching limit</span>
        )}
      </div>
    </div>
  )
}

// Helper component for field wrapper with error and validation styling
export function ValidatedField({
  error,
  touched,
  children,
  showGreen = true,
}) {
  return (
    <div className="relative">
      <div className={`
        ${touched && error ? 'ring-2 ring-red-500' : ''}
        ${touched && !error && showGreen ? 'ring-2 ring-emerald-500' : ''}
      `}>
        {children}
      </div>
      {touched && error && (
        <FieldError error={error} touched={true} />
      )}
      {touched && !error && showGreen && (
        <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
          <span className="inline-block">✓</span> Looks good!
        </p>
      )}
    </div>
  )
}
