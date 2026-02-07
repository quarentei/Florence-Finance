'use client'

import { useState, useRef, useEffect } from 'react'
import FileUpload from './FileUpload'

interface ChatMessage {
  id: string
  type: 'user' | 'assistant'
  content: string
  attachment?: { url: string; type: string; name: string }
  timestamp: Date
}

interface ChatProps {
  onTransactionAdded?: () => void
}

export default function Chat({ onTransactionAdded }: ChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'assistant',
      content: '👋 Olá! Sou seu assistente financeiro. Me conte sobre seus gastos, receitas, ou envie uma foto de nota fiscal.',
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [attachment, setAttachment] = useState<{ url: string; type: string; name: string } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleFileUpload = (file: { url: string; type: string; name: string }) => {
    setAttachment(file)
    setInput(`Processando: ${file.name}`) // Show file name in input
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if ((!input.trim() && !attachment) || loading) return

    // Add user message with attachment if available
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: input || (attachment ? `Anexado: ${attachment.name}` : ''),
      attachment: attachment || undefined,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setAttachment(null)
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.content,
          attachment: attachment,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao processar mensagem')
      }

      // Add assistant response
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: data.mensagem || 'Transação registrada com sucesso! 💰',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMessage])

      // Notify parent that transaction was added
      onTransactionAdded?.()
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 2).toString(),
        type: 'assistant',
        content: `❌ ${error instanceof Error ? error.message : 'Erro ao processar mensagem'}`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-lg border border-gray-200">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs px-4 py-2 rounded-lg ${
                msg.type === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-900'
              }`}
            >
              <p className="text-sm">{msg.content}</p>
              {msg.attachment && (
                <div className="mt-2 text-xs opacity-70">
                  📎 {msg.attachment.name}
                </div>
              )}
              <span className="text-xs opacity-70 mt-1 block">
                {msg.timestamp.toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4 space-y-2">
        {attachment && (
          <div className="bg-blue-50 border border-blue-200 rounded p-2 text-sm text-blue-900 flex items-center justify-between">
            <span>📎 {attachment.name}</span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="text-blue-600 hover:text-blue-700"
            >
              ✕
            </button>
          </div>
        )}
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Descreva seus gastos ou receitas..."
            disabled={loading}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:bg-gray-50"
          />
          <FileUpload
            onFileUpload={handleFileUpload}
            onError={(err) => {
              const errorMsg: ChatMessage = {
                id: Date.now().toString(),
                type: 'assistant',
                content: `❌ ${err}`,
                timestamp: new Date(),
              }
              setMessages((prev) => [...prev, errorMsg])
            }}
          />
          <button
            type="submit"
            disabled={loading || (!input.trim() && !attachment)}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-medium transition"
          >
            📤
          </button>
        </form>
      </div>
    </div>
  )
}
