import { dbHelpers } from '@/lib/db'
import { hashPassword } from '@/lib/auth'

describe('Database helpers', () => {
  // Note: These tests assume a test database is available
  
  describe('User operations', () => {
    it('should hash and create user successfully', async () => {
      const email = `test${Date.now()}@example.com`
      const password = 'testPassword123'
      const hashedPassword = await hashPassword(password)
      
      const userId = dbHelpers.createUser(email, hashedPassword, 'Test User')
      
      expect(userId).toBeDefined()
      expect(typeof userId).toBe('number')
    })

    it('should retrieve user by email', async () => {
      const email = 'teste@teste.com'
      const user = dbHelpers.getUserByEmail(email)
      
      expect(user).toBeDefined()
      expect(user.email).toBe(email)
    })

    it('should retrieve user by id', async () => {
      const user = dbHelpers.getUserById(1)
      
      expect(user).toBeDefined()
      expect(user.id).toBe(1)
    })

    it('should return undefined for non-existent user', () => {
      const user = dbHelpers.getUserByEmail('nonexistent@example.com')
      
      expect(user).toBeUndefined()
    })
  })

  describe('Category operations', () => {
    it('should retrieve all categories', () => {
      const categories = dbHelpers.getCategories()
      
      expect(Array.isArray(categories)).toBe(true)
      expect(categories.length).toBeGreaterThan(0)
    })

    it('should have required category properties', () => {
      const categories = dbHelpers.getCategories()
      const category = categories[0]
      
      expect(category).toHaveProperty('id')
      expect(category).toHaveProperty('nome')
      expect(category).toHaveProperty('tipo')
      expect(category).toHaveProperty('cor')
      expect(category).toHaveProperty('icon')
    })
  })

  describe('Transaction operations', () => {
    it('should create transaction', () => {
      const transactionData = {
        tipo: 'despesa' as const,
        valor: 100.50,
        categoria: 'Alimentação',
        descricao: 'Test transaction',
        data: new Date().toISOString().split('T')[0],
      }
      
      const txId = dbHelpers.createTransaction(1, transactionData)
      
      expect(txId).toBeDefined()
      expect(typeof txId).toBe('number')
    })

    it('should retrieve transactions for user', () => {
      const month = new Date().toISOString().split('T')[0].slice(0, 7)
      const transactions = dbHelpers.getTransactions(1, month)
      
      expect(Array.isArray(transactions)).toBe(true)
    })

    it('should retrieve transaction by id', () => {
      const month = new Date().toISOString().split('T')[0].slice(0, 7)
      const transactions = dbHelpers.getTransactions(1, month)
      
      if (transactions.length > 0) {
        const tx = dbHelpers.getTransactionById(transactions[0].id, 1)
        expect(tx).toBeDefined()
        expect(tx?.id).toBe(transactions[0].id)
      }
    })
  })
})
