import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { showToast } from '../components/ui/Toast'

const MAX_WORDS = 200
const MAX_ATTACHMENT_BYTES = 6 * 1024 * 1024

function countWords(text) {
  const value = String(text || '').trim()
  if (!value) return 0
  return value.split(/\s+/).filter(Boolean).length
}

function safeParseJson(raw, fallback) {
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function buildAuthHeaders() {
  const token = String(localStorage.getItem('authToken') || '')
  const headers = {}

  const currentUser = safeParseJson(localStorage.getItem('currentUser') || '', null)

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

  const buildMockAuth = () => {
    const userKey = currentUser?.id || currentUser?._id || effectiveEmail || `dev_${Date.now()}`
    headers.Authorization = `Bearer mock_token_${userKey}`
    if (effectiveEmail) headers['x-user-email'] = effectiveEmail
    if (currentUser?.fullName || currentUser?.name) headers['x-user-name'] = currentUser.fullName || currentUser.name
    if (currentUser?.role) headers['x-user-role'] = currentUser.role
  }

  // Backend supports mock tokens in the format: mock_token_<USER_ID>
  if (token === 'mock-token') {
    buildMockAuth()
  } else if (token) {
    headers.Authorization = `Bearer ${token}`
  } else if (currentUser) {
    // If app is using local/dev auth without a backend token, still allow Q&A to work.
    buildMockAuth()
  }

  return headers
}

function normalizeQuestion(question) {
  if (!question || typeof question !== 'object') return null
  return {
    ...question,
    _id: question._id || question.id,
    question: question.question || '',
    askedBy: question.askedBy || null,
    attachments: Array.isArray(question.attachments) ? question.attachments : [],
    answers: Array.isArray(question.answers) ? question.answers : [],
    createdAt: question.createdAt,
  }
}

export function QaPage() {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(true)
  const [questions, setQuestions] = useState([])
  const [questionText, setQuestionText] = useState('')
  const [attachments, setAttachments] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const questionWordCount = useMemo(() => countWords(questionText), [questionText])

  const loadQuestions = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/qa/questions', {
        headers: buildAuthHeaders(),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to load questions')
      }

      const rows = Array.isArray(payload?.data) ? payload.data : []
      setQuestions(rows.map(normalizeQuestion).filter(Boolean))
    } catch (error) {
      showToast(error?.message || 'Unable to load Q&A', 'error')
      setQuestions([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadQuestions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onSubmitQuestion = async (event) => {
    event.preventDefault()

    const trimmed = String(questionText || '').trim()
    if (!trimmed) {
      showToast('Please type your question', 'error')
      return
    }

    if (questionWordCount > MAX_WORDS) {
      showToast('Question cannot exceed 200 words', 'error')
      return
    }

    const files = Array.from(attachments || [])
    const tooLarge = files.find((file) => (file?.size || 0) > MAX_ATTACHMENT_BYTES)
    if (tooLarge) {
      showToast('Attachment size must be 6MB or less', 'error')
      return
    }

    setIsSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('question', trimmed)
      files.forEach((file) => formData.append('attachments', file))

      const response = await fetch('/api/qa/questions', {
        method: 'POST',
        headers: buildAuthHeaders(),
        body: formData,
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to post question')
      }

      showToast('Question posted', 'success')
      setQuestionText('')
      setAttachments([])
      await loadQuestions()
    } catch (error) {
      showToast(error?.message || 'Failed to post question', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">Q&amp;A</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">Ask a question or help by answering.</p>
          </div>
          <Button variant="outline" onClick={loadQuestions} disabled={isLoading}>
            Refresh
          </Button>
        </div>

        <form onSubmit={onSubmitQuestion} className="mt-6 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ask a question</label>
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="Type your question (max 200 words)"
            />
            <div className="mt-1 flex items-center justify-between text-xs">
              <span className={questionWordCount > MAX_WORDS ? 'text-red-600' : 'text-gray-500 dark:text-gray-400'}>
                {questionWordCount}/{MAX_WORDS} words
              </span>
              <span className="text-gray-500 dark:text-gray-400">Attachments up to 6MB each</span>
            </div>
          </div>

          <input
            type="file"
            multiple
            onChange={(e) => setAttachments(e.target.files)}
            className="block w-full text-sm text-gray-700 dark:text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 dark:file:bg-primary-900/20 dark:file:text-primary-300"
          />

          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Posting...' : 'Post Question'}
            </Button>
          </div>
        </form>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent questions</h2>
        </div>

        {isLoading ? (
          <div className="p-6 text-gray-600 dark:text-gray-400">Loading...</div>
        ) : questions.length === 0 ? (
          <div className="p-6 text-gray-600 dark:text-gray-400">No questions yet.</div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {questions.map((q) => (
              <button
                key={q._id}
                type="button"
                onClick={() => navigate(`/qa/${q._id}`)}
                className="w-full text-left px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-gray-900 dark:text-white font-medium truncate">
                      {q.question}
                    </p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {q.askedBy?.name ? `Asked by ${q.askedBy.name}` : 'Asked by Unknown'}
                      {q.createdAt ? ` • ${new Date(q.createdAt).toLocaleString()}` : ''}
                    </p>
                  </div>
                  <div className="flex-shrink-0 text-xs text-gray-500 dark:text-gray-400">
                    {Array.isArray(q.answers) ? `${q.answers.length} answers` : '0 answers'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
