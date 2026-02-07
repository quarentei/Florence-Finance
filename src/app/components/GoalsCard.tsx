'use client'

import { useState, useEffect } from 'react'

interface Goal {
  id: number
  categoria: string
  valor_meta: number
  deadline: string
  criada_em: string
}

interface GoalsCardProps {
  transactions: any[]
  loading?: boolean
  onGoalAdded?: () => void
}

export default function GoalsCard({ transactions, loading, onGoalAdded }: GoalsCardProps) {
  const [goals, setGoals] = useState<Goal[]>([])
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    categoria: 'Alimentação',
    valor_meta: '',
    deadline: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [goalsLoading, setGoalsLoading] = useState(true)

  useEffect(() => {
    fetchGoals()
  }, [])

  const fetchGoals = async () => {
    try {
      setGoalsLoading(true)
      const res = await fetch('/api/goals')
      if (res.ok) {
        const data = await res.json()
        setGoals(data)
      }
    } catch (error) {
      console.error('Error fetching goals:', error)
    } finally {
      setGoalsLoading(false)
    }
  }

  const calculateProgress = (goal: Goal): number => {
    const spent = transactions
      .filter((t) => t.categoria === goal.categoria && t.tipo === 'despesa')
      .reduce((sum, t) => sum + t.valor, 0)

    return (spent / goal.valor_meta) * 100
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoria: formData.categoria,
          valor_meta: parseFloat(formData.valor_meta),
          deadline: formData.deadline,
        }),
      })

      if (res.ok) {
        setFormData({ categoria: 'Alimentação', valor_meta: '', deadline: '' })
        setShowForm(false)
        fetchGoals()
        onGoalAdded?.()
      }
    } catch (error) {
      console.error('Error creating goal:', error)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja da meta?')) return

    try {
      const res = await fetch(`/api/goals?id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchGoals()
      }
    } catch (error) {
      console.error('Error deleting goal:', error)
    }
  }

  if (goalsLoading || loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">🎯 Metas Financeiras</h2>
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-20 bg-gray-200 rounded-lg animate-pulse"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-900">🎯 Metas Financeiras</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm font-medium transition"
        >
          {showForm ? '✕' : '+ Nova'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-4 p-4 bg-gray-50 rounded-lg space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Categoria
            </label>
            <select
              value={formData.categoria}
              onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option>Alimentação</option>
              <option>Transporte</option>
              <option>Lazer</option>
              <option>Saúde</option>
              <option>Moradia</option>
              <option>Outros</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Valor da Meta (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={formData.valor_meta}
              onChange={(e) => setFormData({ ...formData, valor_meta: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              placeholder="1000.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Data Limite
            </label>
            <input
              type="date"
              required
              value={formData.deadline}
              onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white py-2 rounded-lg font-medium transition"
          >
            {submitting ? 'Salvando...' : 'Salvar Meta'}
          </button>
        </form>
      )}

      {goals.length === 0 ? (
        <p className="text-gray-500 text-center py-8">Nenhuma meta criada. Crie uma para começar!</p>
      ) : (
        <div className="space-y-4">
          {goals.map((goal) => {
            const progress = calculateProgress(goal)
            const isExceeded = progress > 100

            return (
              <div key={goal.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-medium text-gray-900">{goal.categoria}</p>
                    <p className="text-xs text-gray-500">
                      Limite: {new Date(goal.deadline).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(goal.id)}
                    className="text-red-600 hover:text-red-700 text-sm"
                  >
                    🗑️
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="mb-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        isExceeded ? 'bg-red-600' : 'bg-green-600'
                      }`}
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    R$ {(transactions
                      .filter((t) => t.categoria === goal.categoria && t.tipo === 'despesa')
                      .reduce((sum, t) => sum + t.valor, 0))
                      .toFixed(2)
                      .replace('.', ',')}
                  </span>
                  <span className={isExceeded ? 'text-red-600 font-medium' : 'text-green-600'}>
                    {progress.toFixed(0)}% / R$ {goal.valor_meta.toFixed(2).replace('.', ',')}
                  </span>
                </div>

                {isExceeded && (
                  <p className="text-xs text-red-600 mt-2">
                    ⚠️ Você ultrapassou a meta em R$ {(progress - 100).toFixed(0)}%
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
