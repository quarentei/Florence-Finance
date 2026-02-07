import Database from 'better-sqlite3'
import { Transaction, TransactionCreate, Category, Summary } from '@/types'

// Inicializar database
const db = new Database('database.db')
db.pragma('journal_mode = WAL') // Write-Ahead Logging para melhor performance

// Queries preparadas (compiladas uma vez, executadas múltiplas vezes)
const queries = {
  // Users
  getUserByEmail: db.prepare('SELECT id, email, password, nome, created_at FROM users WHERE email = ?'),
  getUserById: db.prepare('SELECT id, email, nome, created_at FROM users WHERE id = ?'),
  createUser: db.prepare('INSERT INTO users (email, password, nome) VALUES (?, ?, ?)'),
  
  // Categories
  getAllCategories: db.prepare('SELECT * FROM categories ORDER BY tipo DESC, nome ASC'),
  
  // Transactions
  getTransactionsByUser: db.prepare(`
    SELECT * FROM transactions 
    WHERE user_id = ? AND strftime('%Y-%m', data) = ?
    ORDER BY data DESC, created_at DESC
    LIMIT 50
  `),
  
  getTransactionById: db.prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?'),
  
  createTransaction: db.prepare(`
    INSERT INTO transactions (user_id, tipo, valor, categoria, descricao, data)
    VALUES (?, ?, ?, ?, ?, ?)
  `),
  
  updateTransaction: db.prepare(`
    UPDATE transactions 
    SET tipo = ?, valor = ?, categoria = ?, descricao = ?, data = ?
    WHERE id = ? AND user_id = ?
  `),
  
  deleteTransaction: db.prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?'),
  
  // Summary
  getSummaryData: db.prepare(`
    SELECT 
      tipo,
      categoria,
      SUM(valor) as total
    FROM transactions
    WHERE user_id = ? AND strftime('%Y-%m', data) = ?
    GROUP BY tipo, categoria
  `),

  // Recent transactions (últimas 5 para contexto da IA)
  getRecentTransactions: db.prepare(`
    SELECT categoria, valor, tipo, data
    FROM transactions
    WHERE user_id = ?
    ORDER BY created_at DESC
    LIMIT 5
  `)
}

export const dbHelpers = {
  // Users
  getUserByEmail: (email: string) => {
    return queries.getUserByEmail.get(email) as any
  },

  getUserById: (id: number) => {
    return queries.getUserById.get(id) as any
  },
  
  createUser: (email: string, hashedPassword: string, nome: string) => {
    const result = queries.createUser.run(email, hashedPassword, nome)
    return result.lastInsertRowid as number
  },
  
  // Categories
  getCategories: (): Category[] => {
    return queries.getAllCategories.all() as Category[]
  },
  
  // Transactions
  getTransactions: (userId: number, month: string): Transaction[] => {
    return queries.getTransactionsByUser.all(userId, month) as Transaction[]
  },

  getTransactionById: (id: number, userId: number): Transaction | undefined => {
    return queries.getTransactionById.get(id, userId) as Transaction | undefined
  },

  getRecentTransactions: (userId: number): Partial<Transaction>[] => {
    return queries.getRecentTransactions.all(userId) as Partial<Transaction>[]
  },
  
  createTransaction: (userId: number, data: TransactionCreate) => {
    const result = queries.createTransaction.run(
      userId, 
      data.tipo, 
      data.valor, 
      data.categoria, 
      data.descricao || null, 
      data.data
    )
    return result.lastInsertRowid as number
  },
  
  updateTransaction: (id: number, userId: number, data: TransactionCreate) => {
    const result = queries.updateTransaction.run(
      data.tipo, 
      data.valor, 
      data.categoria, 
      data.descricao || null, 
      data.data, 
      id, 
      userId
    )
    return result.changes > 0
  },
  
  deleteTransaction: (id: number, userId: number) => {
    const result = queries.deleteTransaction.run(id, userId)
    return result.changes > 0
  },
  
  // Summary
  getSummary: (userId: number, month: string): Summary => {
    const rows = queries.getSummaryData.all(userId, month) as any[]
    const categories = queries.getAllCategories.all() as Category[]
    
    let receitas = 0
    let despesas = 0
    const categoriaMap = new Map<string, number>()
    
    rows.forEach(row => {
      if (row.tipo === 'receita') {
        receitas += row.total
      } else {
        despesas += row.total
        categoriaMap.set(row.categoria, row.total)
      }
    })
    
    const por_categoria = Array.from(categoriaMap.entries())
      .map(([nome, total]) => {
        const cat = categories.find(c => c.nome === nome)
        return {
          nome,
          total,
          percentual: despesas > 0 ? (total / despesas) * 100 : 0,
          cor: cat?.cor || '#6B7280',
          icon: cat?.icon || '📦'
        }
      })
      .sort((a, b) => b.total - a.total)
    
    return {
      receitas,
      despesas,
      saldo: receitas - despesas,
      por_categoria
    }
  }
}

// Fechar conexão ao terminar processo
process.on('exit', () => db.close())
process.on('SIGINT', () => {
  db.close()
  process.exit(0)
})

export default db
