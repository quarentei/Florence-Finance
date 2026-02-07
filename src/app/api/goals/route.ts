import { NextRequest, NextResponse } from 'next/server'
import Database from 'better-sqlite3'
import { getCurrentUser } from '@/lib/auth'

const db = new Database('database.db')

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const goals = db
      .prepare('SELECT * FROM goals WHERE user_id = ? ORDER BY deadline ASC')
      .all(user.userId) as any[]

    return NextResponse.json(goals)
  } catch (error) {
    console.error('Error fetching goals:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar metas' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { categoria, valor_meta, deadline } = await request.json()

    if (!categoria || !valor_meta || !deadline) {
      return NextResponse.json(
        { error: 'Categoria, valor e data são obrigatórios' },
        { status: 400 }
      )
    }

    if (valor_meta <= 0) {
      return NextResponse.json(
        { error: 'Valor da meta deve ser positivo' },
        { status: 400 }
      )
    }

    const result = db
      .prepare(
        'INSERT INTO goals (user_id, categoria, valor_meta, deadline) VALUES (?, ?, ?, ?)'
      )
      .run(user.userId, categoria, valor_meta, deadline)

    const goal = db
      .prepare('SELECT * FROM goals WHERE id = ?')
      .get(result.lastInsertRowid) as any

    return NextResponse.json(goal, { status: 201 })
  } catch (error) {
    console.error('Error creating goal:', error)
    return NextResponse.json(
      { error: 'Erro ao criar meta' },
      { status: 500 }
    )
  }
}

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
        { error: 'ID da meta é obrigatório' },
        { status: 400 }
      )
    }

    // Verificar que a meta pertence ao usuário
    const goal = db
      .prepare('SELECT * FROM goals WHERE id = ? AND user_id = ?')
      .get(id, user.userId)

    if (!goal) {
      return NextResponse.json(
        { error: 'Meta não encontrada' },
        { status: 404 }
      )
    }

    db.prepare('DELETE FROM goals WHERE id = ?').run(id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting goal:', error)
    return NextResponse.json(
      { error: 'Erro ao deletar meta' },
      { status: 500 }
    )
  }
}
