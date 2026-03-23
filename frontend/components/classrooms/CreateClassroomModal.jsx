import React, { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { Lock, Unlock, X, AlertCircle, Check } from 'lucide-react'
import { useFormValidation, FieldError, CharacterCounter } from '../../hooks/useFormValidation.jsx'
import { useAuth } from '../../context/AuthContext'
import { showToast } from '../ui/Toast'

export function CreateClassroomModal({ isOpen, onClose, onSuccess }) {
  const { user } = useAuth()
  const [tagInput, setTagInput] = useState('')
  const [tagError, setTagError] = useState('')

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
      name: '',
      classroomDescription: '',
      classroomModule: '',
      privacy: 'shared',
      tags: [],
      price: 500,
    },
    async (formData) => {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))
      showToast('Classroom created successfully!', 'success')
      resetForm()
      setTagInput('')
      setTagError('')
      onSuccess()
      onClose()
    }
  )

  // Check if form is valid and can be submitted
  const canSubmit =
    values.name.trim() !== '' &&
    values.classroomDescription.trim() !== '' &&
    values.classroomModule.trim() !== '' &&
    values.privacy &&
    Object.values(errors).every(e => e === '' || e === null || e === undefined)

  const handleTagInput = (e) => {
    const input = e.currentTarget.value
    setTagInput(input)
    setTagError('')
  }

  const handleTagKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && tagInput.trim()) {
      e.preventDefault()
      const trimmedInput = tagInput.trim()
      
      // Check if tag starts with #
      if (!trimmedInput.startsWith('#')) {
        setTagError('Tags must start with # (e.g. #Revision)')
        return
      }
      
      // Extract tag name after #
      const tagName = trimmedInput.substring(1).trim()
      
      if (!tagName) {
        setTagError('Please enter a tag name after #')
        return
      }
      
      if (tagName.length < 2) {
        setTagError('Each tag must be at least 2 characters after the #')
        return
      }
      
      if (tagName.length > 20) {
        setTagError('Each tag must be at most 20 characters after the #')
        return
      }
      
      // Check for duplicates (case-insensitive)
      const newTagWithHash = `#${tagName}`
      if (values.tags.some(t => t.toLowerCase() === newTagWithHash.toLowerCase())) {
        setTagError('This tag already exists')
        return
      }
      
      if (values.tags.length >= 5) {
        setTagError('Maximum 5 tags allowed')
        return
      }
      
      const updatedTags = [...values.tags, newTagWithHash]
      handleChange('tags', updatedTags)
      setTagInput('')
      setTagError('')
    }
  }

  const removeTag = (tagToRemove) => {
    const updatedTags = values.tags.filter((tag) => tag !== tagToRemove)
    handleChange('tags', updatedTags)
    setTagError('')
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    if (!canSubmit) {
      showToast('Please fill all required fields correctly', 'error')
      return
    }

    const isValid = validateAllFields()
    if (isValid) {
      try {
        // Create classroom object with proper structure for ClassroomCard
        const newClassroom = {
          id: Date.now().toString(),
          name: values.name,
          description: values.classroomDescription,
          module: values.classroomModule,
          privacy: values.privacy,
          tags: values.tags.map(t => t.replace(/^#+/, '')), // Remove # for storage
          owner: user?.fullName || 'Unknown',
          ownerName: user?.fullName || 'Unknown',
          ownerId: user?.id || 'unknown',
          ownerRole: user?.role || 'student',
          members: 1,
          memberCount: 1,
          createdDate: new Date().toLocaleDateString(),
          status: 'Active',
          isActive: true,
        }

        // Save to localStorage
        const existingClassrooms = JSON.parse(localStorage.getItem('createdClassrooms') || '[]')
        existingClassrooms.unshift(newClassroom)
        localStorage.setItem('createdClassrooms', JSON.stringify(existingClassrooms))

        await new Promise((resolve) => setTimeout(resolve, 1000))
        showToast('Classroom created successfully!', 'success')
        resetForm()
        setTagInput('')
        setTagError('')
        onSuccess?.()
        onClose()
      } catch (error) {
        showToast('Failed to create classroom. Please try again.', 'error')
      }
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Classroom">
      <form onSubmit={handleFormSubmit} className="space-y-6">
        <div>
          <Input
            label="Classroom Name"
            placeholder="e.g., CS1001 Study Squad"
            value={values.name}
            onChange={(e) => handleChange('name', e.target.value)}
            onBlur={() => handleBlur('name')}
            className={`${
              touched.name && errors.name
                ? 'border-red-500'
                : touched.name && !errors.name
                  ? 'border-emerald-500'
                  : ''
            }`}
          />
          {touched.name && errors.name && <FieldError error={errors.name} touched={true} />}
          {touched.name && !errors.name && (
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
            rows={3}
            className={`block w-full rounded-lg border bg-white dark:bg-gray-800 p-3 text-sm focus:ring-2 focus:ring-primary-500 ${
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
          {charCounts.classroomDescription && (
            <CharacterCounter
              current={charCounts.classroomDescription.current}
              max={charCounts.classroomDescription.max}
            />
          )}
          {touched.classroomDescription && errors.classroomDescription && (
            <FieldError error={errors.classroomDescription} touched={true} />
          )}
          {touched.classroomDescription && !errors.classroomDescription && (
            <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Check className="h-4 w-4" /> Looks good!
            </p>
          )}
        </div>

        <div>
          <Input
            label="Module"
            placeholder="e.g., CS1001, MTH2005"
            value={values.classroomModule}
            onChange={(e) => handleChange('classroomModule', e.target.value)}
            onBlur={() => handleBlur('classroomModule')}
            className={`${
              touched.classroomModule && errors.classroomModule
                ? 'border-red-500'
                : touched.classroomModule && !errors.classroomModule
                  ? 'border-emerald-500'
                  : ''
            }`}
          />
          {touched.classroomModule && errors.classroomModule && (
            <FieldError error={errors.classroomModule} touched={true} />
          )}
          {touched.classroomModule && !errors.classroomModule && (
            <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Check className="h-4 w-4" /> Looks good!
            </p>
          )}
        </div>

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

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Tags (1-5)
          </label>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Type # followed by your tag (e.g. #Revision)"
                value={tagInput}
                onChange={handleTagInput}
                onKeyDown={handleTagKeyDown}
                className={`flex-1 rounded-lg border bg-white dark:bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                  (errors.tags && touched.tags) || tagError
                    ? 'border-red-500 dark:border-red-500'
                    : values.tags.length > 0 && !errors.tags
                      ? 'border-emerald-500 dark:border-emerald-500'
                      : 'border-gray-300 dark:border-gray-700'
                }`}
              />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Type a # followed by your tag and press Enter (e.g. #Revision)
            </p>
            {tagError && <FieldError error={tagError} touched={true} />}
            {values.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {values.tags.map((tag) => (
                  <div
                    key={tag}
                    className="inline-flex items-center gap-2 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 px-3 py-1.5 rounded-full text-sm font-medium"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="hover:text-primary-900 dark:hover:text-primary-200 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {touched.tags && errors.tags && <FieldError error={errors.tags} touched={true} />}
          </div>
        </div>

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

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSubmit}>
            Create Classroom
          </Button>
        </div>
      </form>
    </Modal>
  )
}
