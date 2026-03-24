import React, { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { Lock, Unlock, X, Check } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { showToast } from '../ui/Toast'

export function CreateClassroomModal({ isOpen, onClose, onSuccess }) {
  const { user } = useAuth()

  const [values, setValues] = useState({
    name: '',
    classroomDescription: '',
    classroomModule: '',
    privacy: 'shared',
    tags: [],
    price: 500,
  })

  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [tagInput, setTagInput] = useState('')
  const [tagError, setTagError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    validateField(field, values[field])
  }

  const validateField = (field, value) => {
    let error = ''
    if (field === 'name') {
      const v = (value || '').trim()
      if (v.length === 0) error = 'Classroom name is required'
      else if (v.length < 3) error = 'Name must be at least 3 characters'
      else if (v.length > 60) error = 'Name must be under 60 characters'
    }
    if (field === 'classroomDescription') {
      const v = (value || '').trim()
      if (v.length === 0) error = 'Please enter a description'
    }
    if (field === 'classroomModule') {
      const v = (value || '').trim()
      if (v.length === 0) error = 'Please enter the module name'
      else if (v.length < 3) error = 'Module must be at least 3 characters'
    }
    setErrors((prev) => ({ ...prev, [field]: error }))
    return error
  }

  const canSubmit =
    (values.name || '').trim().length >= 3 &&
    (values.classroomDescription || '').trim().length > 0 &&
    (values.classroomModule || '').trim().length >= 3 &&
    values.privacy !== '' &&
    values.tags.length >= 1 &&
    !isSubmitting

  // ✅ UPDATED — shows error AS the user types without #
  const handleTagInput = (e) => {
    const input = e.target.value
    setTagInput(input)
    if (input.length > 0 && !input.startsWith('#')) {
      setTagError(
        `⚠️ Tags must start with # — try #${input} instead`
      )
    } else {
      setTagError('')
    }
  }

  const handleTagKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && tagInput.trim()) {
      e.preventDefault()
      const trimmedInput = tagInput.trim()

      // ✅ UPDATED — better # validation message
      if (!trimmedInput.startsWith('#')) {
        setTagError(
          `⚠️ "#" symbol is required — did you mean #${trimmedInput}? Fix it and press Enter.`
        )
        return
      }

      const tagName = trimmedInput.substring(1).trim()

      if (!tagName) {
        setTagError('Please enter a tag name after #')
        return
      }
      if (tagName.length < 2) {
        setTagError('Tag must be at least 2 characters after #')
        return
      }
      if (tagName.length > 20) {
        setTagError('Tag must be at most 20 characters after #')
        return
      }

      const newTagWithHash = `#${tagName}`
      if (
        values.tags.some(
          (t) => t.toLowerCase() === newTagWithHash.toLowerCase()
        )
      ) {
        setTagError('This tag already exists')
        return
      }
      if (values.tags.length >= 5) {
        setTagError('Maximum 5 tags allowed')
        return
      }

      handleChange('tags', [...values.tags, newTagWithHash])
      setTagInput('')
      setTagError('')
    }
  }

  const removeTag = (tagToRemove) => {
    handleChange(
      'tags',
      values.tags.filter((tag) => tag !== tagToRemove)
    )
  }

  const resetForm = () => {
    setValues({
      name: '',
      classroomDescription: '',
      classroomModule: '',
      privacy: 'shared',
      tags: [],
      price: 500,
    })
    setErrors({})
    setTouched({})
    setTagInput('')
    setTagError('')
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()

    setTouched({
      name: true,
      classroomDescription: true,
      classroomModule: true,
    })

    const nameError = validateField('name', values.name)
    const descError = validateField('classroomDescription', values.classroomDescription)
    const moduleError = validateField('classroomModule', values.classroomModule)

    if (nameError || descError || moduleError) {
      showToast('Please fix the errors before submitting', 'error')
      return
    }

    if (values.tags.length === 0) {
      setTagError('⚠️ Please add at least 1 tag before creating the classroom')
      return
    }

    try {
      setIsSubmitting(true)

      let currentUser = { fullName: 'Unknown User', role: 'student', id: 'unknown' }
      try {
        const stored = localStorage.getItem('currentUser')
        if (stored) currentUser = JSON.parse(stored) || currentUser
      } catch {
        // keep default
      }

      const newClassroom = {
        id: Date.now().toString(),
        name: values.name.trim(),
        description: values.classroomDescription.trim(),
        module: values.classroomModule.trim(),
        privacy: values.privacy,
        tags: values.tags.map((t) => t.replace(/^#+/, '')),
        owner: currentUser.fullName,
        ownerName: currentUser.fullName,
        ownerId: currentUser.id,
        ownerRole: currentUser.role,
        members: [
          {
            userId: currentUser.id,
            userName: currentUser.fullName,
            role: 'owner',
            joinedAt: new Date().toISOString(),
            userAvatar: currentUser.avatar || '',
          },
        ],
        memberCount: 1,
        createdDate: new Date().toLocaleDateString('en-GB'),
        status: 'Active',
        isActive: true,
        price: values.price,
      }

      let existing = []
      try {
        const raw = localStorage.getItem('createdClassrooms')
        if (raw) {
          const parsed = JSON.parse(raw)
          existing = Array.isArray(parsed) ? parsed : []
        }
      } catch {
        existing = []
      }

      localStorage.setItem(
        'createdClassrooms',
        JSON.stringify([newClassroom, ...existing])
      )

      showToast('Classroom created successfully! 🎉', 'success')
      resetForm()
      if (typeof onSuccess === 'function') onSuccess()
      onClose()
    } catch (error) {
      console.error('Create classroom error:', error)
      showToast('Failed to create classroom. Please try again.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Classroom">
      <form onSubmit={handleFormSubmit} className="space-y-6">

        {/* Classroom Name */}
        <div>
          <Input
            label="Classroom Name"
            placeholder="e.g., CS1001 Study Squad"
            value={values.name}
            onChange={(e) => handleChange('name', e.target.value)}
            onBlur={() => handleBlur('name')}
            className={
              touched.name && errors.name
                ? 'border-red-500'
                : touched.name && !errors.name
                ? 'border-emerald-500'
                : ''
            }
          />
          {touched.name && errors.name && (
            <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
              {errors.name}
            </p>
          )}
          {touched.name && !errors.name && values.name.trim().length >= 3 && (
            <p className="mt-1 text-sm text-emerald-600 flex items-center gap-1">
              <Check className="h-4 w-4" /> Looks good!
            </p>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Description
          </label>
          <textarea
            rows={3}
            className={`block w-full rounded-lg border bg-white dark:bg-gray-800 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${
              touched.classroomDescription && errors.classroomDescription
                ? 'border-red-500 dark:border-red-500'
                : touched.classroomDescription && !errors.classroomDescription
                ? 'border-emerald-500 dark:border-emerald-500'
                : 'border-gray-300 dark:border-gray-700'
            }`}
            placeholder="What is this classroom for?"
            value={values.classroomDescription}
            onChange={(e) => handleChange('classroomDescription', e.target.value)}
            onBlur={() => handleBlur('classroomDescription')}
          />
          <p className="mt-1 text-xs text-gray-400">
            {(values.classroomDescription || '').length}/300
          </p>
          {touched.classroomDescription && errors.classroomDescription && (
            <p className="mt-1 text-sm text-red-500">
              {errors.classroomDescription}
            </p>
          )}
          {touched.classroomDescription &&
            !errors.classroomDescription &&
            values.classroomDescription.trim().length > 0 && (
              <p className="mt-1 text-sm text-emerald-600 flex items-center gap-1">
                <Check className="h-4 w-4" /> Looks good!
              </p>
            )}
        </div>

        {/* Module */}
        <div>
          <Input
            label="Module"
            placeholder="e.g., Web Technologies, Database Management"
            value={values.classroomModule}
            onChange={(e) => handleChange('classroomModule', e.target.value)}
            onBlur={() => handleBlur('classroomModule')}
            className={
              touched.classroomModule && errors.classroomModule
                ? 'border-red-500'
                : touched.classroomModule && !errors.classroomModule
                ? 'border-emerald-500'
                : ''
            }
          />
          {touched.classroomModule && errors.classroomModule && (
            <p className="mt-1 text-sm text-red-500">{errors.classroomModule}</p>
          )}
          {touched.classroomModule &&
            !errors.classroomModule &&
            values.classroomModule.trim().length >= 3 && (
              <p className="mt-1 text-sm text-emerald-600 flex items-center gap-1">
                <Check className="h-4 w-4" /> Looks good!
              </p>
            )}
        </div>

        {/* Privacy */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Privacy Setting
          </label>
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleChange('privacy', 'shared')}
              className={`flex items-center justify-center gap-2 p-3 rounded-lg border transition-all ${
                values.privacy === 'shared'
                  ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400 ring-1 ring-primary-500'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <Unlock className="h-4 w-4" />
              <span className="font-medium text-sm">Shared</span>
            </button>
            <button
              type="button"
              onClick={() => handleChange('privacy', 'private')}
              className={`flex items-center justify-center gap-2 p-3 rounded-lg border transition-all ${
                values.privacy === 'private'
                  ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400 ring-1 ring-primary-500'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <Lock className="h-4 w-4" />
              <span className="font-medium text-sm">Private</span>
            </button>
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Tags{' '}
            <span className="text-red-500">*</span>
            <span className="text-xs font-normal text-gray-400 ml-1">(at least 1 required, max 5)</span>
          </label>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Type # followed by your tag (e.g. #Revision)"
              value={tagInput}
              onChange={handleTagInput}
              onKeyDown={handleTagKeyDown}
              className={`w-full rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors ${
                tagError
                  ? 'border-red-500 dark:border-red-500 bg-red-50 dark:bg-red-900/10'
                  : values.tags.length > 0 && !tagError
                  ? 'border-emerald-500 dark:border-emerald-500'
                  : 'border-gray-300 dark:border-gray-700'
              }`}
            />

            {/* Helper text */}
            <p className="text-xs text-gray-500 dark:text-gray-400">
              💡 Start with <span className="font-bold text-primary-600 dark:text-primary-400">#</span> then your tag name and press <span className="font-bold">Enter</span> — e.g.{' '}
              <span className="text-primary-600 dark:text-primary-400 font-medium">#Revision</span>,{' '}
              <span className="text-primary-600 dark:text-primary-400 font-medium">#GroupProject</span>
            </p>

            {/* Tag error message */}
            {tagError && (
              <div className="flex items-start gap-2 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <span className="text-red-500 text-sm">{tagError}</span>
              </div>
            )}

            {/* Tag success count */}
            {values.tags.length > 0 && !tagError && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <Check className="h-3 w-3" />
                {values.tags.length} tag{values.tags.length !== 1 ? 's' : ''} added
                {values.tags.length < 5 && ` — you can add ${5 - values.tags.length} more`}
              </p>
            )}

            {/* Tag badges */}
            {values.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {values.tags.map((tag) => (
                  <div
                    key={tag}
                    className="inline-flex items-center gap-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-3 py-1.5 rounded-full text-sm font-medium"
                  >
                    <span>#{tag.replace(/^#+/, '')}</span>
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="hover:text-red-500 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Price */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Price
            </label>
            <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
              Rs. {values.price}
            </span>
          </div>
          <input
            type="range"
            min="500"
            max="1000"
            step="50"
            value={values.price}
            onChange={(e) => handleChange('price', parseInt(e.target.value))}
            className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-primary-600"
          />
          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
            <span>Rs. 500</span>
            <span>Rs. 1000</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex justify-end gap-3 pt-4 relative z-10">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Creating...' : 'Create Classroom'}
          </button>
        </div>

      </form>
    </Modal>
  )
}