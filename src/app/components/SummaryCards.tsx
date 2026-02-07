'use client'

import { Summary } from '@/types'

interface SummaryCardsProps {
  summary: Summary | null
  loading?: boolean
}

export default function SummaryCards({ summary, loading }: SummaryCardsProps) {
  if (loading || !summary) {
    return (
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-gray-200 rounded-lg h-24 animate-pulse"></div>
        ))}
      </div>
    )
  }

  const cards = [
    {
      icon: '💰',
      label: 'Receitas',
      value: summary.receitas,
      color: 'bg-green-50',
      textColor: 'text-green-600',
    },
    {
      icon: '💸',
      label: 'Despesas',
      value: summary.despesas,
      color: 'bg-red-50',
      textColor: 'text-red-600',
    },
    {
      icon: '💳',
      label: 'Saldo',
      value: summary.saldo,
      color: 'bg-blue-50',
      textColor: summary.saldo >= 0 ? 'text-blue-600' : 'text-red-600',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cards.map((card, idx) => (
        <div key={idx} className={`${card.color} rounded-lg p-6 border border-gray-200`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">{card.label}</p>
              <p className={`${card.textColor} text-2xl font-bold mt-2`}>
                R$ {card.value.toFixed(2).replace('.', ',')}
              </p>
            </div>
            <div className="text-4xl opacity-30">{card.icon}</div>
          </div>
        </div>
      ))}
    </div>
  )
}
