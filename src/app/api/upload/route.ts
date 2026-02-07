import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { getCurrentUser } from '@/lib/auth'

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads')
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf']

export async function POST(request: NextRequest) {
  try {
    const authPayload = await getCurrentUser()
    if (!authPayload) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'Arquivo não fornecido' }, { status: 400 })
    }

    // Validar tipo de arquivo
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Tipo de arquivo não permitido. Use JPG, PNG ou PDF.' },
        { status: 400 }
      )
    }

    // Validar tamanho
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Arquivo muito grande. Máximo 5MB.' },
        { status: 400 }
      )
    }

    // Criar diretório se não existir
    await mkdir(UPLOAD_DIR, { recursive: true })

    // Gerar nome único do arquivo
    const timestamp = Date.now()
    const userDir = join(UPLOAD_DIR, `user_${authPayload.userId}`)
    await mkdir(userDir, { recursive: true })

    const filename = `${timestamp}_${file.name}`
    const filepath = join(userDir, filename)

    // Salvar arquivo
    const bytes = await file.arrayBuffer()
    await writeFile(filepath, Buffer.from(bytes))

    const publicUrl = `/uploads/user_${authPayload.userId}/${filename}`

    return NextResponse.json({
      success: true,
      filename,
      url: publicUrl,
      size: file.size,
      type: file.type,
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Erro ao fazer upload do arquivo' },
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

    const { filename } = await request.json()
    if (!filename) {
      return NextResponse.json({ error: 'Nome do arquivo não fornecido' }, { status: 400 })
    }

    // Validar que o arquivo é do usuário
    if (!filename.includes(`user_${authPayload.userId}`)) {
      return NextResponse.json(
        { error: 'Acesso negado' },
        { status: 403 }
      )
    }

    // Deletar arquivo
    const { unlink } = await import('fs/promises')
    const filepath = join(UPLOAD_DIR, filename)
    await unlink(filepath)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete error:', error)
    return NextResponse.json(
      { error: 'Erro ao deletar arquivo' },
      { status: 500 }
    )
  }
}
