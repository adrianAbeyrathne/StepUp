import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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

function attachmentHref(url) {
  const value = String(url || '')
  if (!value) return ''
  if (value.startsWith('/uploads/')) return value
  if (value.startsWith('uploads/')) return `/${value}`
  if (value.startsWith('/')) return value
  return `/${value}`
}

export function QaQuestionPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const currentUser = useMemo(() => safeParseJson(localStorage.getItem('currentUser') || '', null), [])

  const normalizeDevEmail = (email) => {
    const raw = String(email || '').trim().toLowerCase()
    if (!raw) return ''
    if (raw.endsWith('.local')) {
      const [localPart] = raw.split('@')
      return `${localPart}@stepup.com`
    }
    return raw
  }

  const currentEmail = normalizeDevEmail(currentUser?.email)

  const [isLoading, setIsLoading] = useState(true)
  const [question, setQuestion] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [answerText, setAnswerText] = useState('')
  const [answerAttachments, setAnswerAttachments] = useState([])

  const [isEditingQuestion, setIsEditingQuestion] = useState(false)
  const [editedQuestionText, setEditedQuestionText] = useState('')

  const [editingAnswerId, setEditingAnswerId] = useState(null)
  const [editedAnswerText, setEditedAnswerText] = useState('')

  const questionWordCount = useMemo(() => countWords(editedQuestionText || question?.question || ''), [editedQuestionText, question?.question])
  const answerWordCount = useMemo(() => countWords(answerText), [answerText])
  const editedAnswerWordCount = useMemo(() => countWords(editedAnswerText), [editedAnswerText])

  const loadQuestion = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/qa/questions/${id}`, {
        headers: buildAuthHeaders(),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to load question')
      }
      setQuestion(payload.data)
      setEditedQuestionText(payload.data?.question || '')
    } catch (error) {
      showToast(error?.message || 'Unable to load question', 'error')
      setQuestion(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadQuestion()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const isQuestionAuthor = useMemo(() => {
    const askedByEmail = String(question?.askedBy?.email || '').trim().toLowerCase()
    return !!currentEmail && askedByEmail === currentEmail
  }, [question?.askedBy?.email, currentEmail])

  const onReportQuestion = async () => {
    const reason = window.prompt('Report reason (optional):', '')
    try {
      const response = await fetch(`/api/qa/questions/${id}/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildAuthHeaders(),
        },
        body: JSON.stringify({ reason: reason || '' }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to report question')
      }
      showToast('Question reported', 'success')
    } catch (error) {
      showToast(error?.message || 'Failed to report question', 'error')
    }
  }

  const onUpdateQuestion = async () => {
    const trimmed = String(editedQuestionText || '').trim()
    if (!trimmed) {
      showToast('Question is required', 'error')
      return
    }
    if (questionWordCount > MAX_WORDS) {
      showToast('Question cannot exceed 200 words', 'error')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/qa/questions/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...buildAuthHeaders(),
        },
        body: JSON.stringify({ question: trimmed }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to update question')
      }

      showToast('Question updated', 'success')
      setIsEditingQuestion(false)
      await loadQuestion()
    } catch (error) {
      showToast(error?.message || 'Failed to update question', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const onDeleteQuestion = async () => {
    if (!window.confirm('Delete this question?')) return
    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/qa/questions/${id}`, {
        method: 'DELETE',
        headers: buildAuthHeaders(),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to delete question')
      }
      showToast('Question deleted', 'success')
      navigate('/qa')
    } catch (error) {
      showToast(error?.message || 'Failed to delete question', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const onSubmitAnswer = async (event) => {
    event.preventDefault()

    const trimmed = String(answerText || '').trim()
    if (!trimmed) {
      showToast('Please type your answer', 'error')
      return
    }
    if (answerWordCount > MAX_WORDS) {
      showToast('Answer cannot exceed 200 words', 'error')
      return
    }

    const files = Array.from(answerAttachments || [])
    const tooLarge = files.find((file) => (file?.size || 0) > MAX_ATTACHMENT_BYTES)
    if (tooLarge) {
      showToast('Attachment size must be 6MB or less', 'error')
      return
    }

    setIsSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('text', trimmed)
      files.forEach((file) => formData.append('attachments', file))

      const response = await fetch(`/api/qa/questions/${id}/answers`, {
        method: 'POST',
        headers: buildAuthHeaders(),
        body: formData,
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to post answer')
      }

      showToast('Answer posted', 'success')
      setAnswerText('')
      setAnswerAttachments([])
      await loadQuestion()
    } catch (error) {
      showToast(error?.message || 'Failed to post answer', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const onToggleUpvote = async (answerId) => {
    try {
      const response = await fetch(`/api/qa/questions/${id}/answers/${answerId}/upvote`, {
        method: 'POST',
        headers: buildAuthHeaders(),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to upvote')
      }
      await loadQuestion()
    } catch (error) {
      showToast(error?.message || 'Failed to upvote', 'error')
    }
  }

  const onReportAnswer = async (answerId) => {
    const reason = window.prompt('Report reason (optional):', '')
    try {
      const response = await fetch(`/api/qa/questions/${id}/answers/${answerId}/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildAuthHeaders(),
        },
        body: JSON.stringify({ reason: reason || '' }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to report answer')
      }
      showToast('Answer reported', 'success')
    } catch (error) {
      showToast(error?.message || 'Failed to report answer', 'error')
    }
  }

  const startEditAnswer = (answer) => {
    setEditingAnswerId(answer?._id)
    setEditedAnswerText(answer?.text || '')
  }

  const cancelEditAnswer = () => {
    setEditingAnswerId(null)
    setEditedAnswerText('')
  }

  const onUpdateAnswer = async () => {
    if (!editingAnswerId) return
    const trimmed = String(editedAnswerText || '').trim()
    if (!trimmed) {
      showToast('Answer is required', 'error')
      return
    }
    if (editedAnswerWordCount > MAX_WORDS) {
      showToast('Answer cannot exceed 200 words', 'error')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/qa/questions/${id}/answers/${editingAnswerId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...buildAuthHeaders(),
        },
        body: JSON.stringify({ text: trimmed }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to update answer')
      }
      showToast('Answer updated', 'success')
      cancelEditAnswer()
      await loadQuestion()
    } catch (error) {
      showToast(error?.message || 'Failed to update answer', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const onDeleteAnswer = async (answerId) => {
    if (!window.confirm('Delete this answer?')) return
    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/qa/questions/${id}/answers/${answerId}`, {
        method: 'DELETE',
        headers: buildAuthHeaders(),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to delete answer')
      }
      showToast('Answer deleted', 'success')
      await loadQuestion()
    } catch (error) {
      showToast(error?.message || 'Failed to delete answer', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const answers = Array.isArray(question?.answers) ? question.answers : []
  const sortedAnswers = useMemo(() => {
    return [...answers].sort((a, b) => {
      const aUpvotes = Array.isArray(a.upvotedBy) ? a.upvotedBy.length : 0
      const bUpvotes = Array.isArray(b.upvotedBy) ? b.upvotedBy.length : 0
      if (bUpvotes !== aUpvotes) return bUpvotes - aUpvotes
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [answers])

  if (isLoading) {
    return <div className="text-gray-600 dark:text-gray-400">Loading...</div>
  }

  if (!question) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <Button variant="outline" onClick={() => navigate('/qa')}>Back</Button>
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
          <p className="text-gray-700 dark:text-gray-300">Question not found.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Button variant="outline" onClick={() => navigate('/qa')}>Back</Button>
        <Button variant="outline" onClick={loadQuestion} disabled={isSubmitting}>Refresh</Button>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white font-display">Question</h1>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {question.askedBy?.name ? `Asked by ${question.askedBy.name}` : 'Asked by Unknown'}
              {question.createdAt ? ` • ${new Date(question.createdAt).toLocaleString()}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button variant="outline" onClick={onReportQuestion} disabled={isSubmitting}>Report</Button>
            {isQuestionAuthor && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setIsEditingQuestion((v) => !v)}
                  disabled={isSubmitting}
                >
                  {isEditingQuestion ? 'Cancel' : 'Edit'}
                </Button>
                <Button variant="danger" onClick={onDeleteQuestion} disabled={isSubmitting}>Delete</Button>
              </>
            )}
          </div>
        </div>

        {isEditingQuestion ? (
          <div className="mt-4 space-y-2">
            <textarea
              value={editedQuestionText}
              onChange={(e) => setEditedQuestionText(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <div className="flex items-center justify-between text-xs">
              <span className={questionWordCount > MAX_WORDS ? 'text-red-600' : 'text-gray-500 dark:text-gray-400'}>
                {questionWordCount}/{MAX_WORDS} words
              </span>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setIsEditingQuestion(false)} disabled={isSubmitting}>Cancel</Button>
                <Button onClick={onUpdateQuestion} disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save'}</Button>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-gray-900 dark:text-white whitespace-pre-wrap">{question.question}</p>
        )}

        {Array.isArray(question.attachments) && question.attachments.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Attachments</p>
            <ul className="mt-2 space-y-1">
              {question.attachments.map((att, index) => (
                <li key={`${att.url || 'att'}_${index}`}>
                  <a
                    href={attachmentHref(att.url)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-primary-700 dark:text-primary-300 hover:underline"
                  >
                    {att.originalName || 'Attachment'}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Post an answer</h2>
        <form onSubmit={onSubmitAnswer} className="mt-4 space-y-3">
          <textarea
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            rows={4}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Type your answer (max 200 words)"
          />
          <div className="flex items-center justify-between text-xs">
            <span className={answerWordCount > MAX_WORDS ? 'text-red-600' : 'text-gray-500 dark:text-gray-400'}>
              {answerWordCount}/{MAX_WORDS} words
            </span>
            <span className="text-gray-500 dark:text-gray-400">Attachments up to 6MB each</span>
          </div>

          <input
            type="file"
            multiple
            onChange={(e) => setAnswerAttachments(e.target.files)}
            className="block w-full text-sm text-gray-700 dark:text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 dark:file:bg-primary-900/20 dark:file:text-primary-300"
          />

          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Posting...' : 'Post Answer'}</Button>
          </div>
        </form>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Answers ({sortedAnswers.length})
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">Sorted by most upvoted first.</p>
        </div>

        {sortedAnswers.length === 0 ? (
          <div className="p-6 text-gray-600 dark:text-gray-400">No answers yet.</div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {sortedAnswers.map((ans) => {
              const authorEmail = String(ans?.answeredBy?.email || '').trim().toLowerCase()
              const isAnswerAuthor = !!currentEmail && authorEmail === currentEmail
              const isEditingThis = editingAnswerId === ans._id
              const upvotes = Array.isArray(ans.upvotedBy) ? ans.upvotedBy.length : 0

              return (
                <div key={ans._id} className="px-6 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {ans.answeredBy?.name ? `Answered by ${ans.answeredBy.name}` : 'Answered by Unknown'}
                        {ans.createdAt ? ` • ${new Date(ans.createdAt).toLocaleString()}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button variant="outline" onClick={() => onToggleUpvote(ans._id)} disabled={isSubmitting}>
                        Upvote ({upvotes})
                      </Button>
                      <Button variant="outline" onClick={() => onReportAnswer(ans._id)} disabled={isSubmitting}>
                        Report
                      </Button>
                      {isAnswerAuthor && (
                        <>
                          <Button
                            variant="outline"
                            onClick={() => (isEditingThis ? cancelEditAnswer() : startEditAnswer(ans))}
                            disabled={isSubmitting}
                          >
                            {isEditingThis ? 'Cancel' : 'Edit'}
                          </Button>
                          <Button variant="danger" onClick={() => onDeleteAnswer(ans._id)} disabled={isSubmitting}>
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {isEditingThis ? (
                    <div className="mt-3 space-y-2">
                      <textarea
                        value={editedAnswerText}
                        onChange={(e) => setEditedAnswerText(e.target.value)}
                        rows={4}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                      <div className="flex items-center justify-between text-xs">
                        <span className={editedAnswerWordCount > MAX_WORDS ? 'text-red-600' : 'text-gray-500 dark:text-gray-400'}>
                          {editedAnswerWordCount}/{MAX_WORDS} words
                        </span>
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={cancelEditAnswer} disabled={isSubmitting}>Cancel</Button>
                          <Button onClick={onUpdateAnswer} disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save'}</Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-gray-900 dark:text-white whitespace-pre-wrap">{ans.text}</p>
                  )}

                  {Array.isArray(ans.attachments) && ans.attachments.length > 0 && (
                    <div className="mt-3">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Attachments</p>
                      <ul className="mt-2 space-y-1">
                        {ans.attachments.map((att, index) => (
                          <li key={`${att.url || 'att'}_${index}`}>
                            <a
                              href={attachmentHref(att.url)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm text-primary-700 dark:text-primary-300 hover:underline"
                            >
                              {att.originalName || 'Attachment'}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
