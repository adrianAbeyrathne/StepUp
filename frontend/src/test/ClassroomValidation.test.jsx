import { describe, it, expect } from 'vitest'

// Validation function for classroom tags
function validateClassroomTag(tag) {
  if (!tag || tag.trim().length === 0) {
    return { valid: false, error: 'Tag cannot be empty' }
  }
  if (!tag.trim().startsWith('#')) {
    return { valid: false, error: 'Tag must start with #' }
  }
  return { valid: true, error: '' }
}

describe('Classroom Tag Validation', () => {
  it('should reject empty tag', () => {
    const result = validateClassroomTag('')
    expect(result.valid).toBe(false)
    expect(result.error).toBe('Tag cannot be empty')
  })

  it('should reject tag without # symbol', () => {
    const result = validateClassroomTag('studygroup')
    expect(result.valid).toBe(false)
    expect(result.error).toBe('Tag must start with #')
  })

  it('should accept valid tag', () => {
    const result = validateClassroomTag('#studygroup')
    expect(result.valid).toBe(true)
    expect(result.error).toBe('')
  })
})