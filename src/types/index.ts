// src/types/index.ts

export type User = {
  id: number
  email: string
  nome: string | null
  created_at: string
}

export type Category = {
  id: number
  nome: string
  tipo: 'despesa' | 'receita'
  cor: string
  icon: string
  orcamento_padrao: number
}

export type Transaction = {
  id: number
  user_id: number
  tipo: 'receita' | 'despesa'
  valor: number
  categoria: string
  descricao: string | null
  data: string // YYYY-MM-DD
  created_at: string
}

export type TransactionCreate = {
  tipo: 'receita' | 'despesa'
  valor: number
  categoria: string
  descricao?: string
  data: string
}

export type TransactionUpdate = TransactionCreate & {
  id: number
}

export type Summary = {
  receitas: number
  despesas: number
  saldo: number
  por_categoria: CategorySummary[]
}

export type CategorySummary = {
  nome: string
  total: number
  percentual: number
  cor: string
  icon: string
}

export type ChatResponse = {
  transacoes: TransactionCreate[]
  mensagem: string
  insights?: string[]
}

export type AuthPayload = {
  userId: number
  email: string
}
