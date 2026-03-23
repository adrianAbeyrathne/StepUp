import React, { useState } from 'react'
import { AlertTriangle, Check } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { useFormValidation, FieldError, CharacterCounter } from '../../hooks/useFormValidation.jsx'
import { showToast } from '../ui/Toast'

export function ReportModal({ isOpen, onClose, materialId, materialTitle }) {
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
      reason: '',
      comments: '',
    },
    async (formData) => {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500))
      showToast('Report submitted. Our team will review this.', 'success')
      resetForm()
      onClose()
    }
  )

  const canSubmit =
    values.reason &&
    !errors.reason &&
    (!values.comments || (charCounts.comments?.current >= 10 && !errors.comments))

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    const isValid = validateAllFields()
    if (isValid) {
      try {
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1500))
        showToast('Report submitted. Our team will review this.', 'success')
        resetForm()
        onClose()
      } catch (error) {
        showToast('Failed to submit report. Please try again.', 'error')
      }
    }
  }

  const reasons = [
    {
      value: 'incorrect',
      label: 'Incorrect Content',
    },
    {
      value: 'inappropriate',
      label: 'Inappropriate Content',
    },
    {
      value: 'duplicate',
      label: 'Duplicate Material',
    },
    {
      value: 'copyright',
      label: 'Copyright Infringement',
    },
    {
      value: 'other',
      label: 'Other Issue',
    },
  ]

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Report Material">
      <form onSubmit={handleFormSubmit} className="space-y-6">
        <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-400">
              Reporting: {materialTitle}
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-500 mt-1">
              Please provide accurate details to help our moderators.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Reason for reporting
          </label>
          <div className="space-y-2">
            {reasons.map((r) => (
              <label
                key={r.value}
                className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                  values.reason === r.value
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <input
                  type="radio"
                  name="reason"
                  value={r.value}
                  checked={values.reason === r.value}
                  onChange={(e) => handleChange('reason', e.target.value)}
                  onBlur={() => handleBlur('reason')}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                />
                <span className="ml-3 text-sm text-gray-900 dark:text-white">
                  {r.label}
                </span>
              </label>
            ))}
          </div>
          {touched.reason && errors.reason && <FieldError error={errors.reason} touched={true} />}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Additional Details (Optional)
          </label>
          <textarea
            rows={4}
            value={values.comments}
            onChange={(e) => handleChange('comments', e.target.value)}
            onBlur={() => handleBlur('comments')}
            className={`block w-full rounded-lg border bg-white dark:bg-gray-800 p-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
              touched.comments && errors.comments
                ? 'border-red-500 dark:border-red-500'
                : touched.comments && !errors.comments && values.comments
                  ? 'border-emerald-500 dark:border-emerald-500'
                  : 'border-gray-300 dark:border-gray-700'
            }`}
            placeholder="Provide additional details (at least 10 characters if you fill this)..."
          />
          {charCounts.comments && (
            <CharacterCounter
              current={charCounts.comments.current}
              max={charCounts.comments.max}
            />
          )}
          {touched.comments && errors.comments && <FieldError error={errors.comments} touched={true} />}
          {touched.comments && !errors.comments && values.comments && (
            <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Check className="h-4 w-4" /> Looks good!
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" disabled={!canSubmit}>
            Submit Report
          </Button>
        </div>
      </form>
    </Modal>
  )
}
