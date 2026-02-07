'use client'

import { useState, useEffect, useRef } from 'react'

interface Alert {
  id: number
  tipo: string
  mensagem: string
  lido: boolean
  criado_em: string
}

interface AlertsBellProps {
  onAlertsUpdate?: (unreadCount: number) => void
}

export default function AlertsBell({ onAlertsUpdate }: AlertsBellProps) {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  const unreadCount = alerts.filter((a) => !a.lido).length

  useEffect(() => {
    fetchAlerts()
    const interval = setInterval(fetchAlerts, 30000) // Refetch every 30s
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    onAlertsUpdate?.(unreadCount)
  }, [unreadCount, onAlertsUpdate])

  // Close panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const fetchAlerts = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/alerts')
      if (res.ok) {
        const data = await res.json()
        setAlerts(data)
      }
    } catch (error) {
      console.error('Error fetching alerts:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsRead = async (id: number, currentLido: boolean) => {
    try {
      const res = await fetch(`/api/alerts?id=${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lido: !currentLido }),
      })

      if (res.ok) {
        fetchAlerts()
      }
    } catch (error) {
      console.error('Error updating alert:', error)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/alerts?id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchAlerts()
      }
    } catch (error) {
      console.error('Error deleting alert:', error)
    }
  }

  const getAlertColor = (tipo: string) => {
    switch (tipo.toLowerCase()) {
      case 'warning':
        return 'bg-yellow-50 border-l-4 border-yellow-400'
      case 'error':
        return 'bg-red-50 border-l-4 border-red-400'
      case 'success':
        return 'bg-green-50 border-l-4 border-green-400'
      default:
        return 'bg-blue-50 border-l-4 border-blue-400'
    }
  }

  const getAlertIcon = (tipo: string) => {
    switch (tipo.toLowerCase()) {
      case 'warning':
        return '⚠️'
      case 'error':
        return '❌'
      case 'success':
        return '✅'
      default:
        return 'ℹ️'
    }
  }

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 hover:bg-gray-100 rounded-lg transition"
        title="Notificações"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-600 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Alerts Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-96 overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-gray-50 border-b border-gray-200 p-4 flex items-center justify-between">
            <h3 className="font-bold text-gray-900">Alertas ({unreadCount} novos)</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-600 hover:text-gray-900"
            >
              ✕
            </button>
          </div>

          {/* Alerts List */}
          {loading ? (
            <div className="p-4 text-center text-gray-500">Carregando...</div>
          ) : alerts.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p>Nenhum alerta no momento 🎉</p>
            </div>
          ) : (
            <div className="divide-y">
              {alerts.map((alert) => (
                <div key={alert.id} className={`p-4 ${getAlertColor(alert.tipo)}`}>
                  <div className="flex gap-3">
                    <span className="text-xl flex-shrink-0">{getAlertIcon(alert.tipo)}</span>
                    <div className="flex-1">
                      <p className="text-sm text-gray-900">{alert.mensagem}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(alert.criado_em).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-3 ml-8">
                    <button
                      onClick={() => handleMarkAsRead(alert.id, alert.lido)}
                      className="text-xs px-2 py-1 hover:bg-black hover:bg-opacity-10 rounded transition"
                    >
                      {alert.lido ? '↩️ Marcar como novo' : '✓ Marcar como lido'}
                    </button>
                    <button
                      onClick={() => handleDelete(alert.id)}
                      className="text-xs px-2 py-1 hover:bg-black hover:bg-opacity-10 rounded transition"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
