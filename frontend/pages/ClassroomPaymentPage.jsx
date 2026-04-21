import { useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { CardElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { showToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import { mockClassrooms } from '../data/mockData'
import {
  getClassroomUpdateEventName,
  respondToInvitation,
} from '../utils/classroomCollaboration'

function readArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readMap(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeArray(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.isArray(value) ? value : []))
  } catch {
    // no-op
  }
}

function writeMap(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value && typeof value === 'object' ? value : {}))
  } catch {
    // no-op
  }
}

function getClassroomById(id) {
  const created = readArray('createdClassrooms')
  const createdMatch = created.find((item) => item?.id?.toString() === id?.toString())
  if (createdMatch) return createdMatch

  const mock = Array.isArray(mockClassrooms) ? mockClassrooms : []
  return mock.find((item) => item?.id?.toString() === id?.toString()) || null
}

export function ClassroomPaymentPage() {
  const stripe = useStripe()
  const elements = useElements()
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { currentUser } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isIntentLoading, setIsIntentLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [cardError, setCardError] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [paymentIntentId, setPaymentIntentId] = useState('')
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    phone: '',
    cardNumber: '',
    expiry: '',
    cvc: '',
    addressLine: '',
    city: '',
    country: '',
    postalCode: '',
  })

  const classroom = useMemo(() => getClassroomById(id), [id])
  const price = Math.max(0, Number(classroom?.price) || 0)

  const params = useMemo(() => new URLSearchParams(location.search), [location.search])
  const paymentIntent = params.get('intent') || 'join'
  const invitationId = params.get('invitationId') || ''

  const authHeaders = useMemo(() => {
    const savedToken = localStorage.getItem('authToken') || ''
    const fallbackMockToken = currentUser?.id ? `mock_token_${currentUser.id}` : ''
    const token = savedToken || fallbackMockToken

    const normalizeDevEmail = (email) => {
      const raw = String(email || '').trim().toLowerCase()
      if (!raw) return ''
      // Backend User model rejects TLDs longer than 3 chars (e.g. .local).
      if (raw.endsWith('.local')) {
        const [localPart] = raw.split('@')
        return `${localPart}@stepup.com`
      }
      return raw
    }

    const effectiveEmail = normalizeDevEmail(currentUser?.email)
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'x-user-email': effectiveEmail,
      'x-user-name': currentUser?.fullName || currentUser?.name || '',
      'x-user-role': currentUser?.role || 'student',
    }
  }, [currentUser])

  const validate = () => {
    const nextErrors = {}

    if (!values.fullName.trim()) nextErrors.fullName = 'Name is required'
    const normalizedEmail = values.email.trim().toLowerCase()
    if (!/^[^\s@]+@gmail\.com$/i.test(normalizedEmail)) nextErrors.email = 'Email must end with @gmail.com'
    if (!/^\d{10}$/.test(values.phone.trim())) nextErrors.phone = 'Phone number must be exactly 10 digits'

    if (!values.addressLine.trim()) nextErrors.addressLine = 'Address is required'
    if (!values.city.trim()) nextErrors.city = 'City is required'
    if (!values.country.trim()) nextErrors.country = 'Country is required'
    if (!values.postalCode.trim()) nextErrors.postalCode = 'Postal code is required'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const ensureJoinedAndMember = () => {
    if (!currentUser?.id || !classroom?.id) return

    const joined = readArray('joinedClassrooms')
    const joinedExists = joined.some((entry) => (
      entry?.classroomId?.toString() === classroom.id?.toString() &&
      entry?.userId?.toString() === currentUser.id?.toString()
    ))

    if (!joinedExists) {
      writeArray('joinedClassrooms', [
        ...joined,
        {
          classroomId: classroom.id,
          userId: currentUser.id,
          joinedAt: new Date().toISOString(),
        },
      ])
    }

    const membersMap = readMap('classroomMembersByClassroom')
    const currentMembers = Array.isArray(membersMap[classroom.id]) ? membersMap[classroom.id] : []
    const memberExists = currentMembers.some((member) => member?.userId?.toString() === currentUser.id?.toString())

    if (!memberExists) {
      membersMap[classroom.id] = [
        ...currentMembers,
        {
          userId: currentUser.id,
          userName: currentUser.fullName || currentUser.name || 'Student',
          role: 'member',
          avatar: currentUser.avatar,
          joinedAt: new Date().toISOString(),
        },
      ]
      writeMap('classroomMembersByClassroom', membersMap)
    }

    const createdClassrooms = readArray('createdClassrooms')
    const updatedClassrooms = createdClassrooms.map((item) => {
      if (item?.id?.toString() !== classroom?.id?.toString()) return item
      const nextCount = Array.isArray(membersMap[classroom.id])
        ? membersMap[classroom.id].length
        : Number(item.memberCount || item.members || 1)
      return {
        ...item,
        memberCount: nextCount,
        members: nextCount,
      }
    })
    writeArray('createdClassrooms', updatedClassrooms)
  }

  const storePayment = () => {
    const payments = readArray('classroomPayments')
    const filtered = payments.filter((entry) => !(
      entry?.classroomId?.toString() === classroom?.id?.toString() &&
      entry?.userId?.toString() === currentUser?.id?.toString()
    ))

    filtered.unshift({
      id: Date.now().toString(),
      classroomId: classroom?.id,
      userId: currentUser?.id,
      amount: price,
      paidAt: new Date().toISOString(),
      method: 'card',
    })

    writeArray('classroomPayments', filtered)
  }

  const downloadReceipt = async (intentId) => {
    if (!intentId) return
    try {
      const query = new URLSearchParams({
        payerName: values.fullName.trim(),
        payerEmail: values.email.trim(),
        payerPhone: values.phone.trim(),
        payerAddressLine: values.addressLine.trim(),
        payerCity: values.city.trim(),
        payerCountry: values.country.trim(),
        payerPostalCode: values.postalCode.trim(),
      })
      const response = await fetch(`/api/payments/classrooms/${id}/receipt/${intentId}?${query.toString()}`, {
        method: 'GET',
        headers: authHeaders,
      })

      if (!response.ok) return

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `receipt-${intentId}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      // no-op
    }
  }

  const handlePay = async (event) => {
    event.preventDefault()

    if (!classroom) {
      showToast('Classroom not found.', 'error')
      return
    }

    if (!currentUser?.id) {
      showToast('Please login to continue payment.', 'error')
      return
    }

    if (!stripe || !elements) {
      showToast('Stripe has not loaded yet. Please wait a moment.', 'error')
      return
    }

    if (!validate()) return

    setIsSubmitting(true)
    setCardError('')

    try {
      let workingClientSecret = clientSecret
      let workingPaymentIntentId = paymentIntentId

      if (!workingClientSecret || !workingPaymentIntentId) {
        setIsIntentLoading(true)
        const intentRes = await fetch(`/api/payments/classrooms/${id}/create-intent`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            amountLkr: price,
            classroomName: classroom?.name || 'Classroom',
          }),
        })

        const intentPayload = await intentRes.json().catch(() => ({}))
        if (!intentRes.ok || !intentPayload?.success) {
          showToast(intentPayload?.message || 'Unable to initialize payment.', 'error')
          return
        }

        workingClientSecret = intentPayload.data?.clientSecret || ''
        workingPaymentIntentId = intentPayload.data?.paymentIntentId || ''
        setClientSecret(workingClientSecret)
        setPaymentIntentId(workingPaymentIntentId)
      }

      const card = elements.getElement(CardElement)
      if (!card) {
        showToast('Card input is not ready.', 'error')
        return
      }

      const confirmResult = await stripe.confirmCardPayment(workingClientSecret, {
        payment_method: {
          card,
          billing_details: {
            name: values.fullName.trim(),
            email: values.email.trim(),
            phone: values.phone.trim(),
            address: {
              line1: values.addressLine.trim(),
              city: values.city.trim(),
              country: values.country.trim().slice(0, 2).toUpperCase() || undefined,
              postal_code: values.postalCode.trim(),
            },
          },
        },
      })

      if (confirmResult.error) {
        setCardError(confirmResult.error.message || 'Payment failed. Please check your card details.')
        return
      }

      if (confirmResult.paymentIntent?.status !== 'succeeded') {
        setCardError('Payment was not completed. Please try again.')
        return
      }

      if (paymentIntent === 'accept-invitation' && invitationId) {
        const response = respondToInvitation({
          classroom,
          user: currentUser,
          decision: 'accept',
          invitationId,
        })

        if (!response.ok) {
          showToast('Unable to complete invitation payment.', 'error')
          return
        }
      } else {
        ensureJoinedAndMember()
      }

      const confirmRes = await fetch(`/api/payments/classrooms/${id}/confirm`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          paymentIntentId: confirmResult.paymentIntent.id,
        }),
      })

      if (!confirmRes.ok) {
        // Do not block the local classroom flow if backend persistence fails.
        const confirmPayload = await confirmRes.json().catch(() => ({}))
        showToast(confirmPayload?.message || 'Payment saved locally. Backend enrollment will sync via webhook.', 'info')
      }

      await downloadReceipt(confirmResult.paymentIntent.id)

      storePayment()

      try {
        window.dispatchEvent(new CustomEvent(getClassroomUpdateEventName(), {
          detail: { at: Date.now(), classroomId: classroom.id, source: 'classroom-payment-page' },
        }))
      } catch {
        // no-op
      }

      showToast('Payment successful. You can now enter the classroom.', 'success')
      navigate(`/classrooms/${classroom.id}`)
    } finally {
      setIsIntentLoading(false)
      setIsSubmitting(false)
    }
  }

  if (!classroom) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Classroom Not Found</h1>
        <Button onClick={() => navigate('/classrooms')}>Back to Classrooms</Button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Classroom Payment</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Enter your card and billing details to continue.</p>
      </div>

      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/40 p-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">Classroom</p>
        <p className="font-semibold text-gray-900 dark:text-white">{classroom?.name || 'Classroom'}</p>
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Amount to Pay</span>
          <span className="text-lg font-bold text-primary-600 dark:text-primary-300">LKR {price}</span>
        </div>
      </div>

      <form className="space-y-4" onSubmit={handlePay}>
        <Input
          label="Cardholder Name"
          placeholder="Full Name"
          value={values.fullName}
          onChange={(e) => setValues((prev) => ({ ...prev, fullName: e.target.value }))}
          error={errors.fullName}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={values.email}
            onChange={(e) => setValues((prev) => ({ ...prev, email: e.target.value }))}
            error={errors.email}
          />
          <Input
            label="Phone"
            placeholder="0712345678"
            value={values.phone}
            inputMode="numeric"
            maxLength={10}
            onChange={(e) => setValues((prev) => ({ ...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
            error={errors.phone}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Card Details</label>
          <div className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-3">
            <CardElement
              options={{
                style: {
                  base: {
                    fontSize: '14px',
                    color: '#111827',
                    '::placeholder': { color: '#9CA3AF' },
                  },
                },
              }}
              onChange={(e) => setCardError(e.error ? e.error.message : '')}
            />
          </div>
          {cardError && <p className="text-xs text-red-600 dark:text-red-400">{cardError}</p>}
        </div>

        <Input
          label="Billing Address"
          placeholder="Address line"
          value={values.addressLine}
          onChange={(e) => setValues((prev) => ({ ...prev, addressLine: e.target.value }))}
          error={errors.addressLine}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="City"
            placeholder="City"
            value={values.city}
            onChange={(e) => setValues((prev) => ({ ...prev, city: e.target.value }))}
            error={errors.city}
          />
          <Input
            label="Country"
            placeholder="Country"
            value={values.country}
            onChange={(e) => setValues((prev) => ({ ...prev, country: e.target.value }))}
            error={errors.country}
          />
          <Input
            label="Postal Code"
            placeholder="Postal"
            value={values.postalCode}
            onChange={(e) => setValues((prev) => ({ ...prev, postalCode: e.target.value }))}
            error={errors.postalCode}
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={() => navigate('/classrooms')}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isIntentLoading ? 'Preparing Payment...' : `Pay LKR ${price}`}
          </Button>
        </div>
      </form>
    </div>
  )
}
