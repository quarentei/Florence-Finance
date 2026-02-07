'use client'

import { Transaction } from '@/types'
import { useState } from 'react'

const categoryEmojis: Record<string, string> = {
  Moradia: '🏠',
  Alimentação: '🍔',
  Transporte: '🚗',
  Saúde: '💊',
  Lazer: '🎮',
  Outros: '📦',
  Salário: '💵',
  Freelance: '💼',
}

interface TransactionListProps {
  transactions: Transaction[]
  loading?: boolean
  onEdit?: (transaction: Transaction) => void
  onDelete?: (id: number) => void
}

export default function TransactionList({
  transactions,
  loading,
  onEdit,
  onDelete,
}: TransactionListProps) {
  const [editingId, setEditingId] = useState<number | null>(null)

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">📋 Transações Recentes</h2>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-gray-200 rounded-lg animate-pulse"></div>
          ))}
        </div>
      </div>
    )
  }

  if (transactions.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">📋 Transações Recentes</h2>
        <p className="text-gray-500 text-center py-8">Sem transações registradas</p>
      </div>
    )
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja deletar esta transação?')) return

    try {
      const res = await fetch(`/api/transactions?id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        onDelete?.(id)
      }
    } catch (error) {
      alert('Erro ao deletar transação')
    }
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">📋 Transações Recentes</h2>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {transactions.map((tx) => (
          <div
            key={tx.id}
            className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition"
          >
            <div className="flex items-center gap-3 flex-1">
              {/* Icon */}
              <div className="text-2xl">{categoryEmojis[tx.categoria] || '📦'}</div>

              {/* Info */}
              <div className="flex-1">
                <p className="font-medium text-gray-900">{tx.descricao}</p>
                <p className="text-xs text-gray-500">
                  {tx.categoria} • {new Date(tx.data).toLocaleDateString('pt-BR')}
                </p>
              </div>
            </div>

            {/* Amount */}
            <div className="text-right mr-4">
              <p
                className={`font-bold text-lg ${
                  tx.tipo === 'receita' ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {tx.tipo === 'receita' ? '+' : '-'} R$ {tx.valor.toFixed(2).replace('.', ',')}
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-1">
              <button
                onClick={() => {
                  setEditingId(tx.id)
                  onEdit?.(tx)
                }}
                className="p-2 hover:bg-blue-100 text-blue-600 rounded transition"
                title="Editar"
              >
                ✏️
              </button>
              <button
                onClick={() => handleDelete(tx.id)}
                className="p-2 hover:bg-red-100 text-red-600 rounded transition"
                title="Deletar"
              >
                🗑️
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
