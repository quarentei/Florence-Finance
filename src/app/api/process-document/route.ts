import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { getCurrentUser } from '@/lib/auth'
import { DocumentProcessor } from '@/lib/document-processor'
import db from '@/lib/db'

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads')
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB for documents
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'application/pdf',
  'text/plain'
]

export async function POST(request: NextRequest) {
  try {
    const authPayload = await getCurrentUser()
    if (!authPayload) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const tipoDocumento = formData.get('tipo') as string || 'documento'

    if (!file) {
      return NextResponse.json({ error: 'Arquivo não fornecido' }, { status: 400 })
    }

    // Validar tipo de arquivo
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          error:
            'Tipo de arquivo não permitido. Use JPG, PNG, GIF, PDF ou TXT.'
        },
        { status: 400 }
      )
    }

    // Validar tamanho
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Arquivo muito grande. Máximo 10MB.' },
        { status: 400 }
      )
    }

    // Criar diretório se não existir
    await mkdir(UPLOAD_DIR, { recursive: true })

    // Gerar nome único do arquivo
    const timestamp = Date.now()
    const userDir = join(UPLOAD_DIR, `user_${authPayload.userId}`)
    await mkdir(userDir, { recursive: true })

    const filename = `${timestamp}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const filepath = join(userDir, filename)

    // Salvar arquivo
    const buffer = await file.arrayBuffer()
    await writeFile(filepath, Buffer.from(buffer))

    // Processar documento com IA
    console.log(`Processando documento: ${filename}`)
    const resultado = await DocumentProcessor.processarDocumento(
      authPayload.userId,
      filepath,
      tipoDocumento
    )

    return NextResponse.json({
      sucesso: true,
      documento: {
        id: resultado.documentId,
        nome: filename,
        tipo: tipoDocumento,
        dataCriacao: new Date().toISOString()
      },
      sugestoes: resultado.suggestions,
      totalSugestoes: resultado.totalProcessed,
      confiancaMedia: resultado.confidence,
      mensagem: `${resultado.totalProcessed} sugestão(ões) gerada(s) com confiança média de ${(resultado.confidence * 100).toFixed(1)}%`
    })
  } catch (error) {
    console.error('Erro ao processar documento:', error)

    const mensagem =
      error instanceof Error ? error.message : 'Erro ao processar o documento'

    return NextResponse.json(
      {
        sucesso: false,
        erro: mensagem,
        detalhes:
          process.env.NODE_ENV === 'development'
            ? (error instanceof Error ? error.stack : String(error))
            : undefined
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const authPayload = await getCurrentUser()
    if (!authPayload) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    // Buscar histórico de uploads
    const query = `
      SELECT 
        d.*,
        COUNT(s.id) as sugestoes_totais,
        SUM(CASE WHEN s.status = 'pendente' THEN 1 ELSE 0 END) as sugestoes_pendentes
      FROM document_uploads d
      LEFT JOIN suggestions s ON d.id = s.document_id
      WHERE d.user_id = ?
      GROUP BY d.id
      ORDER BY d.criado_em DESC
      LIMIT 20
    `

    const uploads = db.prepare(query).all(authPayload.userId)

    return NextResponse.json({
      sucesso: true,
      uploads: uploads || []
    })
  } catch (error) {
    console.error('Erro ao buscar uploads:', error)
    return NextResponse.json(
      { sucesso: false, erro: 'Erro ao buscar histórico' },
      { status: 500 }
    )
  }
}
