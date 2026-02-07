import { hashPassword, verifyPassword } from '@/lib/auth'

describe('Auth utilities', () => {
  it('should hash password correctly', async () => {
    const password = 'testPassword123'
    const hash = await hashPassword(password)

    expect(hash).toBeDefined()
    expect(hash).not.toBe(password)
    expect(hash.length).toBeGreaterThan(10)
  })

  it('should verify password correctly', async () => {
    const password = 'testPassword123'
    const hash = await hashPassword(password)

    const isValid = await verifyPassword(password, hash)
    expect(isValid).toBe(true)
  })

  it('should reject incorrect password', async () => {
    const password = 'testPassword123'
    const wrongPassword = 'wrongPassword'
    const hash = await hashPassword(password)

    const isValid = await verifyPassword(wrongPassword, hash)
    expect(isValid).toBe(false)
  })

  it('should handle special characters in password', async () => {
    const password = '@#$%&*()[]{}!?'
    const hash = await hashPassword(password)
    const isValid = await verifyPassword(password, hash)

    expect(isValid).toBe(true)
  })
})
