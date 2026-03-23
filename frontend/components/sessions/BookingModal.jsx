import React, { useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { CreditCard, CheckCircle } from 'lucide-react'
import { Input } from '../ui/Input'

export function BookingModal({ isOpen, onClose, session }) {
  const [step, setStep] = useState(1)
  const [isProcessing, setIsProcessing] = useState(false)
  const handleConfirm = async () => {
    setIsProcessing(true)
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setIsProcessing(false)
    setStep(2)
  }
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Book Session">
      {step === 1 ? (
        <div className="space-y-6">
          <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg space-y-2">
            <h4 className="font-bold text-gray-900 dark:text-white">
              {session.title}
            </h4>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {new Date(session.date).toLocaleDateString()} at {session.time}
            </p>
            <div className="flex justify-between items-center pt-2 border-t border-gray-200 dark:border-gray-700">
              <span className="text-sm font-medium">Total Price</span>
              <span className="text-lg font-bold text-primary-600">
                {session.price === 0 ? 'Free' : `LKR ${session.price}`}
              </span>
            </div>
          </div>

          {session.price > 0 && (
            <div className="space-y-4">
              <h5 className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-2">
                <CreditCard className="h-4 w-4" /> Payment Details
              </h5>
              <Input placeholder="Card Number" />
              <div className="grid grid-cols-2 gap-4">
                <Input placeholder="MM/YY" />
                <Input placeholder="CVC" />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleConfirm} isLoading={isProcessing}>
              {session.price > 0 ? 'Pay & Confirm' : 'Confirm Booking'}
            </Button>
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            Booking Confirmed!
          </h3>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            You have successfully booked this session. Check your email for
            details.
          </p>
          <Button onClick={onClose} className="w-full">
            Done
          </Button>
        </div>
      )}
    </Modal>
  )
}
