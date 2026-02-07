'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Chat from '@/app/components/Chat'
import SummaryCards from '@/app/components/SummaryCards'
import PizzaChart from '@/app/components/PizzaChart'
import TransactionList from '@/app/components/TransactionList'
import GoalsCard from '@/app/components/GoalsCard'
import AlertsBell from '@/app/components/AlertsBell'
import { Transaction, Summary, User } from '@/types'

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [summary, setSummary] = useState<Summary | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  // Fetch user data and transactions
  const fetchData = async () => {
    try {
      setLoading(true)

      // Fetch user (will redirect if not authenticated)
      const userRes = await fetch('/api/auth/user')
      if (!userRes.ok) {
        router.push('/login')
        return
      }
      const userData = await userRes.json()
      setUser(userData)

      // Fetch transactions and summary for the month
      const txRes = await fetch(`/api/transactions?month=${currentMonth}`)
      if (txRes.ok) {
        const data = await txRes.json()
        setTransactions(data.transactions || [])
        setSummary(data.summary || null)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [currentMonth])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/login')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  const handlePreviousMonth = () => {
    const [year, month] = currentMonth.split('-').map(Number)
    let newMonth = month - 1
    let newYear = year
    if (newMonth < 1) {
      newMonth = 12
      newYear--
    }
    setCurrentMonth(`${newYear}-${String(newMonth).padStart(2, '0')}`)
  }

  const handleNextMonth = () => {
    const [year, month] = currentMonth.split('-').map(Number)
    let newMonth = month + 1
    let newYear = year
    if (newMonth > 12) {
      newMonth = 1
      newYear++
    }
    setCurrentMonth(`${newYear}-${String(newMonth).padStart(2, '0')}`)
  }

  const handleTransactionAdded = () => {
    // Refetch data when a new transaction is added
    fetchData()
  }

  const formatMonthDisplay = (monthStr: string) => {
    const [year, month] = monthStr.split('-').map(Number)
    const months = [
      'Janeiro',
      'Fevereiro',
      'Março',
      'Abril',
      'Maio',
      'Junho',
      'Julho',
      'Agosto',
      'Setembro',
      'Outubro',
      'Novembro',
      'Dezembro',
    ]
    return `${months[month - 1]} ${year}`
  }

  if (loading && !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4">💰</div>
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">💰 Financeiro IA</h1>
              <p className="text-sm text-gray-600 mt-1">{formatMonthDisplay(currentMonth)}</p>
            </div>

            <div className="flex items-center gap-4">
              {/* Month Navigation */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePreviousMonth}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                  title="Mês anterior"
                >
                  ◀️
                </button>
                <span className="text-sm font-medium text-gray-700 min-w-[140px] text-center">
                  {formatMonthDisplay(currentMonth)}
                </span>
                <button
                  onClick={handleNextMonth}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                  title="Próximo mês"
                >
                  ▶️
                </button>
              </div>

              {/* User Info & Logout */}
              <div className="flex items-center gap-2 pl-4 border-l border-gray-200">
                <AlertsBell />
                <span className="text-sm text-gray-700">{user?.nome || user?.email}</span>
                <button
                  onClick={handleLogout}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                  title="Logout"
                >
                  🚪
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Summary & Charts */}
          <div className="lg:col-span-2 space-y-6">
            {/* Summary Cards */}
            <SummaryCards summary={summary} loading={loading} />

            {/* Pizza Chart */}
            <PizzaChart summary={summary} loading={loading} />

            {/* Transaction List */}
            <TransactionList
              transactions={transactions}
              loading={loading}
              onDelete={() => fetchData()}
            />

            {/* Goals Card */}
            <GoalsCard
              transactions={transactions}
              loading={loading}
              onGoalAdded={fetchData}
            />
          </div>

          {/* Right Column: Chat */}
          <div className="lg:col-span-1">
            <div className="h-full min-h-96 lg:min-h-screen sticky top-20">
              <Chat onTransactionAdded={handleTransactionAdded} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
