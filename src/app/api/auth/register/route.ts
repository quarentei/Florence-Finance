import { NextRequest, NextResponse } from 'next/server'
import { dbHelpers } from '@/lib/db'
import { hashPassword, createToken, setAuthCookie } from '@/lib/auth'
import { validarEmail } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, nome } = body

    // Validação básica
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email e senha são obrigatórios' },
        { status: 400 }
      )
    }

    if (!validarEmail(email)) {
      return NextResponse.json(
        { error: 'Email inválido' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Senha deve ter no mínimo 6 caracteres' },
        { status: 400 }
      )
    }

    // Verificar se email já existe
    const existingUser = dbHelpers.getUserByEmail(email)
    
    if (existingUser) {
      return NextResponse.json(
        { error: 'Email já cadastrado' },
        { status: 409 }
      )
    }

    // Hash da senha
    const hashedPassword = await hashPassword(password)

    // Criar usuário
    const userId = dbHelpers.createUser(email, hashedPassword, nome || '')

    // Criar token e setar cookie
    const token = await createToken(userId, email)
    await setAuthCookie(token)

    return NextResponse.json({
      success: true,
      user: {
        id: userId,
        email,
        nome: nome || ''
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Erro no registro:', error)
    return NextResponse.json(
      { error: 'Erro ao criar conta' },
      { status: 500 }
    )
  }
}
