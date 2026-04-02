import React, { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { Calendar } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { showToast } from '../ui/Toast'

export function ScheduleSessionModal({ 
  isOpen, 
  onClose, 
  classroomId,
  onSuccess 
}) {
  const { currentUser } = useAuth()
  const [values, setValues] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    duration: 60
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    
    const newSession = {
      id: Date.now().toString(),
      classroomId: classroomId,
      scheduledBy: currentUser?.fullName || 'Unknown',
      title: values.title.trim(),
      description: values.description.trim(),
      date: values.date,
      time: values.time,
      duration: parseInt(values.duration),
      meetingLink: null,
      createdAt: new Date().toISOString()
    }

    try {
      const existing = JSON.parse(
        localStorage.getItem('classroomSessions') || '[]'
      )
      localStorage.setItem(
        'classroomSessions',
        JSON.stringify([newSession, ...existing])
      )
      
      showToast('Session scheduled successfully!', 'success')
      onSuccess()
      onClose()
      
      setValues({
        title: '',
        description: '',
        date: '',
        time: '',
        duration: 60
      })
    } catch (err) {
      showToast('Failed to schedule session', 'error')
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Schedule Session">
      <form onSubmit={handleSubmit} className="space-y-4">
        
        <Input
          label="Session Title"
          placeholder="e.g., Study Session - Chapter 3"
          value={values.title}
          onChange={(e) => setValues(prev => ({ 
            ...prev, 
            title: e.target.value 
          }))}
          required
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Description (Optional)
          </label>
          <textarea
            rows={3}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 text-sm"
            placeholder="What will you cover in this session?"
            value={values.description}
            onChange={(e) => setValues(prev => ({ 
              ...prev, 
              description: e.target.value 
            }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Date"
            type="date"
            value={values.date}
            onChange={(e) => setValues(prev => ({ 
              ...prev, 
              date: e.target.value 
            }))}
            required
          />

          <Input
            label="Time"
            type="time"
            value={values.time}
            onChange={(e) => setValues(prev => ({ 
              ...prev, 
              time: e.target.value 
            }))}
            required
          />
        </div>

        <Input
          label="Duration (minutes)"
          type="number"
          min="15"
          max="180"
          step="15"
          value={values.duration}
          onChange={(e) => setValues(prev => ({ 
            ...prev, 
            duration: e.target.value 
          }))}
          required
        />

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" leftIcon={<Calendar className="h-4 w-4" />}>
            Schedule Session
          </Button>
        </div>
      </form>
    </Modal>
  )
}
