import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { DocumentProcessor } from '@/lib/document-processor'
import db from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authPayload = await getCurrentUser()
    if (!authPayload) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'pendente'
    const limite = parseInt(searchParams.get('limit') || '50', 10)

    // Buscar sugestões
    const suggestions = await DocumentProcessor.buscarSugestoesPendentes(
      authPayload.userId
    )

    // Filtrar por status se especificado
    let filtered = suggestions
    if (status !== 'todos') {
      filtered = suggestions.filter((s) => s.status === status)
    }

    // Limitar resultados
    filtered = filtered.slice(0, limite)

    // Formatar resposta
    const formatted = filtered.map((s) => ({
      id: s.id,
      tipo: s.tipo,
      valor: s.valor,
      categoria: s.categoria,
      descricao: s.descricao,
      data: s.data,
      confianca: s.confianca,
      origem: s.origem,
      status: s.status,
      documentoNome: s.nome_arquivo,
      documentoTipo: s.tipo_documento,
      criadaEm: s.criada_em
    }))

    return NextResponse.json({
      sucesso: true,
      total: filtered.length,
      sugestoes: formatted
    })
  } catch (error) {
    console.error('Erro ao buscar sugestões:', error)
    return NextResponse.json(
      { sucesso: false, erro: 'Erro ao buscar sugestões' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const authPayload = await getCurrentUser()
    if (!authPayload) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const body = await request.json()
    const { id, acao, atualizacoes } = body

    if (!id || !acao) {
      return NextResponse.json(
        { erro: 'ID e ação são obrigatórios' },
        { status: 400 }
      )
    }

    let resultado

    switch (acao) {
      case 'aprovar':
        resultado = await DocumentProcessor.aprovarSugestao(
          authPayload.userId,
          id
        )
        return NextResponse.json({
          sucesso: true,
          mensagem: 'Sugestão aprovada e transação criada',
          transactionId: resultado
        })

      case 'rejeitar':
        await DocumentProcessor.rejeitarSugestao(
          authPayload.userId,
          id,
          atualizacoes?.motivo
        )
        return NextResponse.json({
          sucesso: true,
          mensagem: 'Sugestão rejeitada'
        })

      case 'duplicada':
        await DocumentProcessor.marcarComoDuplicada(
          authPayload.userId,
          id
        )
        return NextResponse.json({
          sucesso: true,
          mensagem: 'Marcada como duplicada'
        })

      case 'editar':
        // Permitir edição de sugestão antes de aprovar
        if (!atualizacoes) {
          return NextResponse.json(
            { erro: 'Atualizações não fornecidas' },
            { status: 400 }
          )
        }

        const sugestao = db
          .prepare('SELECT * FROM suggestions WHERE id = ? AND user_id = ?')
          .get(id, authPayload.userId)

        if (!sugestao) {
          return NextResponse.json(
            { erro: 'Sugestão não encontrada' },
            { status: 404 }
          )
        }

        // Atualizar apenas campos editáveis
        const updateQuery = `
          UPDATE suggestions 
          SET 
            tipo = COALESCE(?, tipo),
            valor = COALESCE(?, valor),
            categoria = COALESCE(?, categoria),
            descricao = COALESCE(?, descricao),
            data = COALESCE(?, data)
          WHERE id = ?
        `

        db.prepare(updateQuery).run(
          atualizacoes.tipo || null,
          atualizacoes.valor !== undefined ? atualizacoes.valor : null,
          atualizacoes.categoria || null,
          atualizacoes.descricao || null,
          atualizacoes.data || null,
          id
        )

        return NextResponse.json({
          sucesso: true,
          mensagem: 'Sugestão atualizada'
        })

      default:
        return NextResponse.json(
          { erro: 'Ação não reconhecida' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Erro ao processar sugestão:', error)
    const mensagem =
      error instanceof Error ? error.message : 'Erro ao processar sugestão'
    return NextResponse.json(
      { sucesso: false, erro: mensagem },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authPayload = await getCurrentUser()
    if (!authPayload) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { erro: 'ID da sugestão não fornecido' },
        { status: 400 }
      )
    }

    // Verificar se sugestão pertence ao usuário
    const sugestao = db
      .prepare('SELECT * FROM suggestions WHERE id = ? AND user_id = ?')
      .get(id, authPayload.userId)

    if (!sugestao) {
      return NextResponse.json(
        { erro: 'Sugestão não encontrada' },
        { status: 404 }
      )
    }

    // Deletar sugestão
    db.prepare('DELETE FROM suggestions WHERE id = ?').run(id)

    return NextResponse.json({
      sucesso: true,
      mensagem: 'Sugestão deletada com sucesso'
    })
  } catch (error) {
    console.error('Erro ao deletar sugestão:', error)
    return NextResponse.json(
      { sucesso: false, erro: 'Erro ao deletar sugestão' },
      { status: 500 }
    )
  }
}
