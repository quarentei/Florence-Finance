import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { dbHelpers } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authPayload = await getCurrentUser()

    if (!authPayload) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const user = dbHelpers.getUserById(authPayload.userId)

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })
    }

    return NextResponse.json({
      id: user.id,
      email: user.email,
      nome: user.nome,
      created_at: user.created_at,
    })
  } catch (error) {
    console.error('User fetch error:', error)
    return NextResponse.json(
      { error: 'Erro ao buscar usuário' },
      { status: 500 }
    )
  }
}
