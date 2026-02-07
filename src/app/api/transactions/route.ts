import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { dbHelpers } from '@/lib/db'
import { mesAtual } from '@/lib/utils'
import { TransactionCreate } from '@/types'

// GET - Listar transações e resumo
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const month = searchParams.get('month') || mesAtual()

    // Buscar transações e resumo
    const transacoes = dbHelpers.getTransactions(user.userId, month)
    const resumo = dbHelpers.getSummary(user.userId, month)
    const categorias = dbHelpers.getCategories()

    return NextResponse.json({
      transacoes,
      resumo,
      categorias,
      mes: month
    })

  } catch (error) {
    console.error('Erro ao buscar transações:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar transações' },
      { status: 500 }
    )
  }
}

// POST - Criar transação
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const body = await request.json()
    const { tipo, valor, categoria, descricao, data }: TransactionCreate = body

    // Validação
    if (!tipo || !valor || !categoria || !data) {
      return NextResponse.json(
        { error: 'Campos obrigatórios: tipo, valor, categoria, data' },
        { status: 400 }
      )
    }

    if (tipo !== 'receita' && tipo !== 'despesa') {
      return NextResponse.json(
        { error: 'Tipo deve ser "receita" ou "despesa"' },
        { status: 400 }
      )
    }

    if (valor <= 0) {
      return NextResponse.json(
        { error: 'Valor deve ser maior que zero' },
        { status: 400 }
      )
    }

    // Criar transação
    const id = dbHelpers.createTransaction(user.userId, {
      tipo,
      valor,
      categoria,
      descricao,
      data
    })

    // Buscar transação criada
    const transacao = dbHelpers.getTransactionById(id, user.userId)

    return NextResponse.json({
      success: true,
      transacao
    }, { status: 201 })

  } catch (error) {
    console.error('Erro ao criar transação:', error)
    return NextResponse.json(
      { error: 'Erro ao criar transação' },
      { status: 500 }
    )
  }
}

// PATCH - Atualizar transação
export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const body = await request.json()
    const { id, tipo, valor, categoria, descricao, data } = body

    if (!id) {
      return NextResponse.json(
        { error: 'ID da transação é obrigatório' },
        { status: 400 }
      )
    }

    // Validação
    if (!tipo || !valor || !categoria || !data) {
      return NextResponse.json(
        { error: 'Campos obrigatórios: tipo, valor, categoria, data' },
        { status: 400 }
      )
    }

    // Atualizar
    const updated = dbHelpers.updateTransaction(id, user.userId, {
      tipo,
      valor,
      categoria,
      descricao,
      data
    })

    if (!updated) {
      return NextResponse.json(
        { error: 'Transação não encontrada' },
        { status: 404 }
      )
    }

    // Buscar transação atualizada
    const transacao = dbHelpers.getTransactionById(id, user.userId)

    return NextResponse.json({
      success: true,
      transacao
    })

  } catch (error) {
    console.error('Erro ao atualizar transação:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar transação' },
      { status: 500 }
    )
  }
}

// DELETE - Deletar transação
export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'ID da transação é obrigatório' },
        { status: 400 }
      )
    }

    // Deletar
    const deleted = dbHelpers.deleteTransaction(parseInt(id), user.userId)

    if (!deleted) {
      return NextResponse.json(
        { error: 'Transação não encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Transação deletada'
    })

  } catch (error) {
    console.error('Erro ao deletar transação:', error)
    return NextResponse.json(
      { error: 'Erro ao deletar transação' },
      { status: 500 }
    )
  }
}
