'use client'

import { useState, useEffect } from 'react'
import { formatCurrency, formatDate } from '@/app/utils/formatting'

interface Suggestion {
  id: number
  tipo: 'receita' | 'despesa'
  valor: number
  categoria: string
  descricao: string
  data: string
  confianca: number
  origem: 'ocr' | 'text' | 'whatsapp'
  documentoNome: string
  status: string
}

interface ReviewBoardProps {
  onSuggestionApproved?: (suggestion: Suggestion) => void
  onSuggestionRejected?: (suggestion: Suggestion) => void
}

interface UndoAction {
  id: number
  type: 'approve' | 'reject' | 'duplicate'
  suggestion: Suggestion
  timestamp: number
}

const CATEGORY_EMOJIS: Record<string, string> = {
  Moradia: '🏠',
  Alimentação: '🍔',
  Transporte: '🚗',
  Saúde: '💊',
  Lazer: '🎮',
  Outros: '📦',
  Salário: '💵',
  Freelance: '💼'
}

const ORIGEM_LABELS: Record<string, string> = {
  ocr: '📷 OCR',
  text: '📝 Texto',
  whatsapp: '💬 WhatsApp'
}

export default function ReviewBoard({
  onSuggestionApproved,
  onSuggestionRejected
}: ReviewBoardProps) {
  const [sugestoes, setSugestoes] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [edicoes, setEdicoes] = useState<Record<number, Partial<Suggestion>>>({})
  const [filtroConfianca, setFiltroConfianca] = useState(0.5)
  const [filtroCategoria, setFiltroCategoria] = useState('')
  const [termoBusca, setTermoBusca] = useState('')
  const [ordenacao, setOrdenacao] = useState<'data' | 'valor' | 'confianca' | 'categoria'>('confianca')
  const [ordenacaoAsc, setOrdenacaoAsc] = useState(false)
  const [estadoProcessamento, setEstadoProcessamento] = useState<Record<number, 'processando' | 'sucesso' | 'erro'>>({})
  const [selecionados, setSelecionados] = useState<Set<number>>(new Set())
  const [undoStack, setUndoStack] = useState<UndoAction[]>([])
  const [totalSugestoes, setTotalSugestoes] = useState(0)

  // Buscar sugestões
  useEffect(() => {
    buscarSugestoes()
    const intervalo = setInterval(buscarSugestoes, 10000)
    return () => clearInterval(intervalo)
  }, [])

  // Limpar undo stack após 5 minutos
  useEffect(() => {
    if (undoStack.length === 0) return

    const timer = setTimeout(() => {
      const agora = Date.now()
      setUndoStack((prev) => prev.filter((item) => agora - item.timestamp < 5 * 60 * 1000))
    }, 5 * 60 * 1000)

    return () => clearTimeout(timer)
  }, [undoStack])

  const buscarSugestoes = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/suggestions?status=pendente')
      const data = await res.json()

      if (data.sucesso) {
        setSugestoes(data.sugestoes)
        setTotalSugestoes(data.total || data.sugestoes.length)
        setSelecionados(new Set())
      }
    } catch (error) {
      console.error('Erro ao buscar sugestões:', error)
    } finally {
      setLoading(false)
    }
  }

  // Filtrar e ordenar sugestões
  const sugestoesFiltradas = sugestoes
    .filter((s) => {
      if (s.confianca < filtroConfianca) return false
      if (filtroCategoria && s.categoria !== filtroCategoria) return false
      if (termoBusca && !s.descricao.toLowerCase().includes(termoBusca.toLowerCase())) return false
      return true
    })
    .sort((a, b) => {
      let resultado = 0
      switch (ordenacao) {
        case 'data':
          resultado = new Date(b.data).getTime() - new Date(a.data).getTime()
          break
        case 'valor':
          resultado = b.valor - a.valor
          break
        case 'confianca':
          resultado = b.confianca - a.confianca
          break
        case 'categoria':
          resultado = a.categoria.localeCompare(b.categoria)
          break
      }
      return ordenacaoAsc ? -resultado : resultado
    })

  const getConfiancaCor = (confianca: number): string => {
    if (confianca >= 0.9) return 'bg-green-50 border-green-300 hover:bg-green-100'
    if (confianca >= 0.7) return 'bg-yellow-50 border-yellow-300 hover:bg-yellow-100'
    return 'bg-orange-50 border-orange-300 hover:bg-orange-100'
  }

  const getTipoCor = (tipo: string): string => {
    return tipo === 'receita' ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'
  }

  const toggleSelecionado = (id: number) => {
    const novo = new Set(selecionados)
    if (novo.has(id)) {
      novo.delete(id)
    } else {
      novo.add(id)
    }
    setSelecionados(novo)
  }

  const selecionarTodos = () => {
    if (selecionados.size === sugestoesFiltradas.length) {
      setSelecionados(new Set())
    } else {
      setSelecionados(new Set(sugestoesFiltradas.map((s) => s.id)))
    }
  }

  const handleAprovarBulk = async () => {
    if (selecionados.size === 0) return

    const ids = Array.from(selecionados)
    for (const id of ids) {
      const sugestao = sugestoes.find((s) => s.id === id)
      if (sugestao) {
        await handleAprovar(sugestao)
      }
    }
  }

  const handleRejeitarBulk = async () => {
    if (selecionados.size === 0) return

    const ids = Array.from(selecionados)
    for (const id of ids) {
      const sugestao = sugestoes.find((s) => s.id === id)
      if (sugestao) {
        await handleRejeitar(sugestao)
      }
    }
  }

  const handleAprovar = async (sugestao: Suggestion) => {
    try {
      setEstadoProcessamento((prev) => ({ ...prev, [sugestao.id]: 'processando' }))

      const atualizacoes = edicoes[sugestao.id] || {}
      const payload = {
        id: sugestao.id,
        acao: 'aprovar',
        atualizacoes: Object.keys(atualizacoes).length > 0 ? atualizacoes : undefined
      }

      const res = await fetch('/api/suggestions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()

      if (data.sucesso) {
        setEstadoProcessamento((prev) => ({ ...prev, [sugestao.id]: 'sucesso' }))

        setSugestoes((prev) => prev.filter((s) => s.id !== sugestao.id))
        setEdicoes((prev) => {
          const novo = { ...prev }
          delete novo[sugestao.id]
          return novo
        })
        setSelecionados((prev) => {
          const novo = new Set(prev)
          novo.delete(sugestao.id)
          return novo
        })

        // Adicionar ao undo stack
        setUndoStack((prev) => [
          ...prev,
          { id: sugestao.id, type: 'approve', suggestion: sugestao, timestamp: Date.now() }
        ])

        if (onSuggestionApproved) {
          onSuggestionApproved(sugestao)
        }

        setTimeout(() => {
          setEstadoProcessamento((prev) => {
            const novo = { ...prev }
            delete novo[sugestao.id]
            return novo
          })
        }, 2000)
      } else {
        throw new Error(data.erro || 'Erro ao aprovar')
      }
    } catch (error) {
      console.error('Erro ao aprovar sugestão:', error)
      setEstadoProcessamento((prev) => ({ ...prev, [sugestao.id]: 'erro' }))

      setTimeout(() => {
        setEstadoProcessamento((prev) => {
          const novo = { ...prev }
          delete novo[sugestao.id]
          return novo
        })
      }, 2000)
    }
  }

  const handleRejeitar = async (sugestao: Suggestion) => {
    try {
      setEstadoProcessamento((prev) => ({ ...prev, [sugestao.id]: 'processando' }))

      const res = await fetch('/api/suggestions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: sugestao.id,
          acao: 'rejeitar',
          atualizacoes: { motivo: 'Rejeitado pelo usuário' }
        })
      })

      const data = await res.json()

      if (data.sucesso) {
        setSugestoes((prev) => prev.filter((s) => s.id !== sugestao.id))
        setSelecionados((prev) => {
          const novo = new Set(prev)
          novo.delete(sugestao.id)
          return novo
        })

        // Adicionar ao undo stack
        setUndoStack((prev) => [
          ...prev,
          { id: sugestao.id, type: 'reject', suggestion: sugestao, timestamp: Date.now() }
        ])

        if (onSuggestionRejected) {
          onSuggestionRejected(sugestao)
        }

        setEstadoProcessamento((prev) => {
          const novo = { ...prev }
          delete novo[sugestao.id]
          return novo
        })
      } else {
        throw new Error(data.erro || 'Erro ao rejeitar')
      }
    } catch (error) {
      console.error('Erro ao rejeitar sugestão:', error)
    }
  }

  const handleDuplicada = async (sugestao: Suggestion) => {
    try {
      const res = await fetch('/api/suggestions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: sugestao.id, acao: 'duplicada' })
      })

      const data = await res.json()

      if (data.sucesso) {
        setSugestoes((prev) => prev.filter((s) => s.id !== sugestao.id))
        setSelecionados((prev) => {
          const novo = new Set(prev)
          novo.delete(sugestao.id)
          return novo
        })

        // Adicionar ao undo stack
        setUndoStack((prev) => [
          ...prev,
          { id: sugestao.id, type: 'duplicate', suggestion: sugestao, timestamp: Date.now() }
        ])
      }
    } catch (error) {
      console.error('Erro ao marcar como duplicada:', error)
    }
  }

  const handleDesfazer = async () => {
    if (undoStack.length === 0) return

    const ultimaAcao = undoStack[undoStack.length - 1]

    try {
      // Restaurar sugestão - aqui seria necessário chamar um endpoint de desfazer
      // Por enquanto, apenas reabrir a sugestão
      setSugestoes((prev) => [...prev, ultimaAcao.suggestion])
      setUndoStack((prev) => prev.slice(0, -1))
      console.log(`Desfeita ação: ${ultimaAcao.type}`)
    } catch (error) {
      console.error('Erro ao desfazer:', error)
    }
  }

  const handleEditarChange = (sugestaoId: number, campo: keyof Suggestion, valor: any) => {
    setEdicoes((prev) => ({
      ...prev,
      [sugestaoId]: { ...prev[sugestaoId], [campo]: valor }
    }))
  }

  if (loading && sugestoesFiltradas.length === 0) {
    return (
      <div className="space-y-4 p-6">
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mb-3">
            <svg className="w-6 h-6 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.1" />
              <path
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>
          <p className="text-gray-500">Buscando sugestões...</p>
        </div>
      </div>
    )
  }

  if (sugestoesFiltradas.length === 0 && !termoBusca && filtroCategoria === '' && filtroConfianca === 0.5) {
    return (
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
        <div className="text-4xl mb-2">✓</div>
        <h3 className="font-semibold text-gray-700">Nenhuma sugestão pendente</h3>
        <p className="text-gray-500 text-sm mt-1">Upload arquivos para que a IA gere sugestões de transações</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Barra de progresso */}
      <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-3">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-blue-900">
            Progresso: <strong>{sugestoesFiltradas.length}</strong> de <strong>{totalSugestoes}</strong> pendentes
          </span>
          <span className="text-xs text-blue-700">
            {selecionados.size > 0 && `${selecionados.size} selecionado(s)`}
          </span>
        </div>
        <div className="w-full h-2 bg-blue-200 rounded-full overflow-hidden">
          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${((totalSugestoes - sugestoesFiltradas.length) / totalSugestoes) * 100}%` }} />
        </div>
      </div>

      {/* Undo button */}
      {undoStack.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 flex justify-between items-center">
          <span className="text-sm text-yellow-800">
            <strong>{undoStack.length}</strong> ação(ões) podem ser desfeita(s) nos próximos 5 minutos
          </span>
          <button
            onClick={handleDesfazer}
            className="px-3 py-1.5 bg-yellow-500 text-white rounded hover:bg-yellow-600 text-sm font-medium"
          >
            ↶ Desfazer
          </button>
        </div>
      )}

      {/* Filtros e busca */}
      <div className="bg-white p-4 rounded-lg border border-gray-200 space-y-3">
        {/* Busca */}
        <div>
          <input
            type="text"
            placeholder="🔍 Buscar por descrição..."
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Confiança */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Confiança: {Math.round(filtroConfianca * 100)}%</label>
            <input
              type="range"
              min="0"
              max="100"
              step="10"
              value={Math.round(filtroConfianca * 100)}
              onChange={(e) => setFiltroConfianca(parseFloat(e.target.value) / 100)}
              className="w-full"
            />
          </div>

          {/* Categoria */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Categoria</label>
            <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option value="">Todas</option>
              <option value="Moradia">🏠 Moradia</option>
              <option value="Alimentação">🍔 Alimentação</option>
              <option value="Transporte">🚗 Transporte</option>
              <option value="Saúde">💊 Saúde</option>
              <option value="Lazer">🎮 Lazer</option>
              <option value="Salário">💵 Salário</option>
              <option value="Freelance">💼 Freelance</option>
              <option value="Outros">📦 Outros</option>
            </select>
          </div>

          {/* Ordenação */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Ordenar por</label>
            <select value={ordenacao} onChange={(e) => setOrdenacao(e.target.value as any)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option value="confianca">Confiança</option>
              <option value="data">Data</option>
              <option value="valor">Valor</option>
              <option value="categoria">Categoria</option>
            </select>
          </div>

          {/* Botões */}
          <div className="flex gap-2 items-end">
            <button onClick={buscarSugestoes} className="flex-1 px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm font-medium">
              🔄 Atualizar
            </button>
            <button
              onClick={() => setOrdenacaoAsc(!ordenacaoAsc)}
              className="px-3 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 text-sm font-medium"
              title={ordenacaoAsc ? 'Descendente' : 'Ascendente'}
            >
              {ordenacaoAsc ? '↑' : '↓'}
            </button>
          </div>
        </div>
      </div>

      {/* Bulk actions bar */}
      {selecionados.size > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex justify-between items-center">
          <span className="text-sm font-medium text-blue-900">
            <input type="checkbox" checked={selecionados.size === sugestoesFiltradas.length} onChange={selecionarTodos} className="mr-2" />
            {selecionados.size} selecionado(s)
          </span>
          <div className="flex gap-2">
            <button
              onClick={handleAprovarBulk}
              className="px-4 py-1.5 bg-green-500 text-white rounded hover:bg-green-600 text-sm font-medium"
            >
              ✓ Aprovar Tudo ({selecionados.size})
            </button>
            <button
              onClick={handleRejeitarBulk}
              className="px-4 py-1.5 bg-red-500 text-white rounded hover:bg-red-600 text-sm font-medium"
            >
              ✕ Rejeitar Tudo ({selecionados.size})
            </button>
          </div>
        </div>
      )}

      {/* Sugestões */}
      <div className="space-y-2">{sugestoesFiltradas.map((sugestao) => (
        <div key={sugestao.id} className={`border-l-4 rounded-lg p-4 transition-colors cursor-pointer ${getConfiancaCor(sugestao.confianca)} ${selecionados.has(sugestao.id) ? 'ring-2 ring-blue-500' : ''}`} onClick={() => !editandoId && toggleSelecionado(sugestao.id)}>
          {/* Card content remains the same as before, but now with checkbox */}
          {editandoId === sugestao.id ? (
            // Modo edição (mantém igual ao original)
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                  <select
                    value={edicoes[sugestao.id]?.tipo || sugestao.tipo}
                    onChange={(e) => handleEditarChange(sugestao.id, 'tipo', e.target.value as 'receita' | 'despesa')}
                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                  >
                    <option value="despesa">Despesa</option>
                    <option value="receita">Receita</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Valor</label>
                  <input
                    type="number"
                    step="0.01"
                    value={edicoes[sugestao.id]?.valor !== undefined ? edicoes[sugestao.id].valor : sugestao.valor}
                    onChange={(e) => handleEditarChange(sugestao.id, 'valor', parseFloat(e.target.value))}
                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data</label>
                  <input
                    type="date"
                    value={edicoes[sugestao.id]?.data || sugestao.data}
                    onChange={(e) => handleEditarChange(sugestao.id, 'data', e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
                <select
                  value={edicoes[sugestao.id]?.categoria || sugestao.categoria}
                  onChange={(e) => handleEditarChange(sugestao.id, 'categoria', e.target.value)}
                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                >
                  <option value="Moradia">🏠 Moradia</option>
                  <option value="Alimentação">🍔 Alimentação</option>
                  <option value="Transporte">🚗 Transporte</option>
                  <option value="Saúde">💊 Saúde</option>
                  <option value="Lazer">🎮 Lazer</option>
                  <option value="Salário">💵 Salário</option>
                  <option value="Freelance">💼 Freelance</option>
                  <option value="Outros">📦 Outros</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <input
                  type="text"
                  value={edicoes[sugestao.id]?.descricao || sugestao.descricao}
                  onChange={(e) => handleEditarChange(sugestao.id, 'descricao', e.target.value)}
                  maxLength={50}
                  className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => handleAprovar(sugestao)}
                  disabled={estadoProcessamento[sugestao.id] === 'processando'}
                  className="flex-1 px-3 py-1.5 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400 text-sm font-medium"
                >
                  {estadoProcessamento[sugestao.id] === 'processando' ? '⏳ Processando...' : '✓ Aprovar'}
                </button>
                <button onClick={() => setEditandoId(null)} className="flex-1 px-3 py-1.5 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm font-medium">
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            // Modo visualização
            <div className="space-y-2">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selecionados.has(sugestao.id)}
                  onChange={() => toggleSelecionado(sugestao.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-1"
                />

                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xl">{CATEGORY_EMOJIS[sugestao.categoria] || '📦'}</span>
                    <span className="font-semibold text-gray-800">{sugestao.categoria}</span>
                    <span className={`text-xs px-2 py-1 rounded font-medium ${getTipoCor(sugestao.tipo)}`}>
                      {sugestao.tipo.toUpperCase()}
                    </span>
                  </div>

                  <p className="text-gray-700 mb-1">{sugestao.descricao}</p>

                  <div className="flex flex-wrap gap-3 text-xs text-gray-600 mb-2">
                    <span>📅 {formatDate(sugestao.data)}</span>
                    <span>{ORIGEM_LABELS[sugestao.origem] || sugestao.origem}</span>
                    {sugestao.documentoNome && <span>📄 {sugestao.documentoNome}</span>}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-800 mb-2">{formatCurrency(sugestao.valor)}</div>

                  {/* Barra de confiança */}
                  <div className="mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-gray-300 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            sugestao.confianca >= 0.9 ? 'bg-green-500' : sugestao.confianca >= 0.7 ? 'bg-yellow-500' : 'bg-orange-500'
                          }`}
                          style={{ width: `${sugestao.confianca * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-gray-700 w-8 text-right">{Math.round(sugestao.confianca * 100)}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Botões de ação */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setEditandoId(sugestao.id)}
                  className="flex-1 px-3 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm font-medium"
                >
                  ✏️ Editar
                </button>
                <button
                  onClick={() => handleAprovar(sugestao)}
                  disabled={estadoProcessamento[sugestao.id] === 'processando'}
                  className="flex-1 px-3 py-1.5 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400 text-sm font-medium"
                >
                  {estadoProcessamento[sugestao.id] === 'processando' ? '⏳' : '✓'}
                </button>
                <button onClick={() => handleRejeitar(sugestao)} className="flex-1 px-3 py-1.5 bg-red-500 text-white rounded hover:bg-red-600 text-sm font-medium">
                  ✕
                </button>
                <button
                  onClick={() => handleDuplicada(sugestao)}
                  className="px-3 py-1.5 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm font-medium"
                  title="Marcar como duplicada"
                >
                  🔄
                </button>
              </div>
            </div>
          )}
        </div>
      ))}</div>
    </div>
  )
}

  // Buscar sugestões
  useEffect(() => {
    buscarSugestoes()
    const intervalo = setInterval(buscarSugestoes, 10000) // Atualizar a cada 10s
    return () => clearInterval(intervalo)
  }, [])
