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

    const { searchParams } = new URL(request.url)
    const unreadOnly = searchParams.get('unread') === 'true'

    let query = 'SELECT * FROM alerts WHERE user_id = ?'
    const params = [user.userId]

    if (unreadOnly) {
      query += ' AND lido = 0'
    }

    query += ' ORDER BY criado_em DESC LIMIT 50'

    const alerts = db.prepare(query).all(...params) as any[]

    return NextResponse.json(alerts)
  } catch (error) {
    console.error('Error fetching alerts:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar alertas' },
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

    const { tipo, mensagem } = await request.json()

    if (!tipo || !mensagem) {
      return NextResponse.json(
        { error: 'Tipo e mensagem são obrigatórios' },
        { status: 400 }
      )
    }

    const result = db
      .prepare(
        'INSERT INTO alerts (user_id, tipo, mensagem, lido) VALUES (?, ?, ?, 0)'
      )
      .run(user.userId, tipo, mensagem)

    const alert = db
      .prepare('SELECT * FROM alerts WHERE id = ?')
      .get(result.lastInsertRowid) as any

    return NextResponse.json(alert, { status: 201 })
  } catch (error) {
    console.error('Error creating alert:', error)
    return NextResponse.json(
      { error: 'Erro ao criar alerta' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const { lido } = await request.json()

    if (!id) {
      return NextResponse.json(
        { error: 'ID do alerta é obrigatório' },
        { status: 400 }
      )
    }

    // Verificar que o alerta pertence ao usuário
    const alert = db
      .prepare('SELECT * FROM alerts WHERE id = ? AND user_id = ?')
      .get(id, user.userId)

    if (!alert) {
      return NextResponse.json(
        { error: 'Alerta não encontrado' },
        { status: 404 }
      )
    }

    db.prepare('UPDATE alerts SET lido = ? WHERE id = ?').run(lido ? 1 : 0, id)

    const updated = db
      .prepare('SELECT * FROM alerts WHERE id = ?')
      .get(id) as any

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating alert:', error)
    return NextResponse.json(
      { error: 'Erro ao atualizar alerta' },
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
        { error: 'ID do alerta é obrigatório' },
        { status: 400 }
      )
    }

    // Verificar que o alerta pertence ao usuário
    const alert = db
      .prepare('SELECT * FROM alerts WHERE id = ? AND user_id = ?')
      .get(id, user.userId)

    if (!alert) {
      return NextResponse.json(
        { error: 'Alerta não encontrado' },
        { status: 404 }
      )
    }

    db.prepare('DELETE FROM alerts WHERE id = ?').run(id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting alert:', error)
    return NextResponse.json(
      { error: 'Erro ao deletar alerta' },
      { status: 500 }
    )
  }
}
