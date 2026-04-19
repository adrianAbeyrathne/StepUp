import { describe, it, expect } from 'vitest'

// Simple validation function to test
function validateMaterialTitle(title) {
  if (!title || title.trim().length === 0) {
    return { valid: false, error: 'Title is required' }
  }
  if (title.trim().length < 3) {
    return { valid: false, error: 'Title must be at least 3 characters' }
  }
  return { valid: true, error: '' }
}

describe('Material Upload Validation', () => {
  it('should reject empty title', () => {
    const result = validateMaterialTitle('')
    expect(result.valid).toBe(false)
    expect(result.error).toBe('Title is required')
  })

  it('should reject title shorter than 3 characters', () => {
    const result = validateMaterialTitle('AB')
    expect(result.valid).toBe(false)
    expect(result.error).toBe('Title must be at least 3 characters')
  })

  it('should accept valid title', () => {
    const result = validateMaterialTitle('Data Structures Notes')
    expect(result.valid).toBe(true)
    expect(result.error).toBe('')
  })
})