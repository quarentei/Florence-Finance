import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { dbHelpers } from '@/lib/db'
import { processarMensagem, processarMensagemComVisao, gerarInsights } from '@/lib/ai'
import { mesAtual } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const body = await request.json()
    const { mensagem, attachment } = body

    if (!mensagem?.trim() && !attachment) {
      return NextResponse.json(
        { error: 'Mensagem ou arquivo é obrigatório' },
        { status: 400 }
      )
    }

    // Buscar histórico recente para contexto
    const historicoRecente = dbHelpers.getRecentTransactions(user.userId)

    // Processar com IA baseado no tipo de entrada
    let resultado
    if (attachment) {
      // Processar com visão (para arquivos)
      resultado = await processarMensagemComVisao(
        attachment.url,
        attachment.type,
        mensagem || '',
        historicoRecente as any
      )
    } else {
      // Processar texto normalmente
      resultado = await processarMensagem(mensagem, historicoRecente as any)
    }

    // Salvar transações no banco
    const transacoesCriadas = []
    for (const transacao of resultado.transacoes) {
      try {
        const id = dbHelpers.createTransaction(user.userId, transacao)
        const transacaoCriada = dbHelpers.getTransactionById(id, user.userId)
        if (transacaoCriada) {
          transacoesCriadas.push(transacaoCriada)
        }
      } catch (error) {
        console.error('Erro ao salvar transação:', error)
        // Continuar com próximas transações mesmo se uma falhar
      }
    }

    // Gerar insights básicos
    if (transacoesCriadas.length > 0) {
      const resumo = dbHelpers.getSummary(user.userId, mesAtual())
      const primeiraTransacao = resultado.transacoes[0]
      const insights = gerarInsights(resumo, primeiraTransacao)
      
      if (insights.length > 0) {
        resultado.insights = insights
      }
    }

    return NextResponse.json({
      success: true,
      mensagem: resultado.mensagem,
      transacoes: transacoesCriadas,
      insights: resultado.insights || []
    })

  } catch (error: any) {
    console.error('Erro no chat:', error)
    
    // Retornar mensagem de erro amigável
    return NextResponse.json(
      { 
        error: error.message || 'Erro ao processar mensagem',
        mensagem: '❌ Desculpe, não consegui processar sua mensagem. Tente ser mais específico com valores e descrições.'
      },
      { status: 500 }
    )
  }
}
