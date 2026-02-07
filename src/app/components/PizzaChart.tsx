'use client'

import { Summary } from '@/types'

interface PizzaChartProps {
  summary: Summary | null
  loading?: boolean
}

const categoryColors: Record<string, string> = {
  Moradia: '#ef4444',       // red
  Alimentação: '#f59e0b',   // amber
  Transporte: '#3b82f6',    // blue
  Saúde: '#10b981',         // emerald
  Lazer: '#8b5cf6',         // violet
  Outros: '#6b7280',        // gray
  Salário: '#10b981',       // emerald (green)
  Freelance: '#06b6d4',     // cyan
}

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

export default function PizzaChart({ summary, loading }: PizzaChartProps) {
  if (loading || !summary || summary.por_categoria.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">📊 Gastos por Categoria</h2>
        <div className="h-48 bg-gray-100 rounded-lg animate-pulse"></div>
      </div>
    )
  }

  // Filtrar apenas despesas
  const despesas = summary.por_categoria.filter((c) => {
    const tipo = summary.receitas > 0 ? 'despesa' : 'receita'
    return !['Salário', 'Freelance'].includes(c.nome)
  })

  if (despesas.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">📊 Gastos por Categoria</h2>
        <p className="text-gray-500 text-center py-8">Sem despesas registradas</p>
      </div>
    )
  }

  // Calcular conic-gradient
  let accumulatedPercentage = 0
  const stops = despesas.map((cat) => {
    const start = accumulatedPercentage
    accumulatedPercentage += cat.percentual
    const end = accumulatedPercentage
    const color = categoryColors[cat.nome] || '#6b7280'
    return `${color} ${start}% ${end}%`
  })

  const conicGradient = `conic-gradient(${stops.join(',')})`

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-6">📊 Gastos por Categoria</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Pizza Chart */}
        <div className="flex justify-center items-center">
          <div
            className="relative w-40 h-40 rounded-full shadow-lg"
            style={{
              background: conicGradient,
            }}
          >
            {/* Center circle to make it look like a donut */}
            <div className="absolute inset-6 bg-white rounded-full flex items-center justify-center">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">
                  R$ {summary.despesas.toFixed(0)}
                </p>
                <p className="text-xs text-gray-600">Total</p>
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="space-y-3 overflow-y-auto max-h-60">
          {despesas.map((cat) => (
            <div key={cat.nome} className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: categoryColors[cat.nome] || '#6b7280' }}
                ></div>
                <span className="text-gray-700">
                  {categoryEmojis[cat.nome]} {cat.nome}
                </span>
              </div>
              <div className="text-right">
                <p className="font-semibold text-gray-900">R$ {cat.total.toFixed(2).replace('.', ',')}</p>
                <p className="text-gray-500">{cat.percentual.toFixed(1)}%</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
