import Anthropic from '@anthropic-ai/sdk'
import { format } from 'date-fns'
import db from './db'
import fs from 'fs/promises'
import path from 'path'

interface ProcessedDocument {
  suggestions: SuggestedTransaction[]
  documentId: number
  totalProcessed: number
  confidence: number
}

interface SuggestedTransaction {
  tipo: 'receita' | 'despesa'
  valor: number
  categoria: string
  descricao: string
  data: string
  confianca: number
  origem: 'ocr' | 'text' | 'whatsapp'
}

interface DocumentData {
  tipo_documento: string
  conteudo: string
  origem?: string
}

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || ''
})

const CATEGORIAS = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Lazer',
  'Outros',
  'Salário',
  'Freelance'
]

export class DocumentProcessor {
  private static readonly CONFIDENCE_THRESHOLD = 0.5
  private static readonly MAX_RETRIES = 3

  /**
   * Processa um documento e gera sugestões de transações com confiança
   */
  static async processarDocumento(
    userId: number,
    caminhoArquivo: string,
    tipoDocumento: string
  ): Promise<ProcessedDocument> {
    try {
      // 1. Ler arquivo
      const conteudo = await this.lerArquivo(caminhoArquivo, tipoDocumento)

      // 2. Chamar Claude para extrair dados
      const dados = await this.extrairDados(conteudo, tipoDocumento)

      // 3. Gerar sugestões com confiança
      const suggestions = await this.gerarSugestoes(
        userId,
        dados.transacoes,
        dados.confianca,
        tipoDocumento
      )

      // 4. Armazenar sugestões no banco de dados
      const documentId = await this.armazenarSugestoes(userId, suggestions, caminhoArquivo, tipoDocumento)

      // 5. Atualizar padrões de aprendizado
      await this.atualizarPadroes(userId, suggestions)

      return {
        suggestions,
        documentId,
        totalProcessed: suggestions.length,
        confidence: dados.confianca
      }
    } catch (error) {
      console.error('Erro ao processar documento:', error)
      throw error
    }
  }

  /**
   * Lê arquivo de diferentes formatos
   */
  private static async lerArquivo(
    caminhoArquivo: string,
    tipoDocumento: string
  ): Promise<DocumentData> {
    const extensao = path.extname(caminhoArquivo).toLowerCase()

    if (['.jpg', '.jpeg', '.png', '.gif'].includes(extensao)) {
      // Para imagens, ler como base64
      const buffer = await fs.readFile(caminhoArquivo)
      return {
        tipo_documento: 'imagem',
        conteudo: buffer.toString('base64'),
        origem: extensao
      }
    } else if (extensao === '.pdf') {
      // PDFs precisariam de processamento especial
      const buffer = await fs.readFile(caminhoArquivo)
      return {
        tipo_documento: 'pdf',
        conteudo: buffer.toString('base64'),
        origem: 'pdf'
      }
    } else if (extensao === '.txt') {
      const conteudo = await fs.readFile(caminhoArquivo, 'utf-8')
      return {
        tipo_documento: 'texto',
        conteudo,
        origem: 'txt'
      }
    } else {
      throw new Error(`Tipo de arquivo não suportado: ${extensao}`)
    }
  }

  /**
   * Extrai dados usando Claude com vision e análise
   */
  private static async extrairDados(
    dados: DocumentData,
    tipoDocumento: string
  ): Promise<{ transacoes: any[]; confianca: number }> {
    const hoje = format(new Date(), 'yyyy-MM-dd')

    const mensageContent: any[] = []

    // Adicionar imagem se for base64
    if (tipoDocumento === 'imagem' || dados.tipo_documento === 'imagem') {
      mensageContent.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: `image/${dados.origem}`,
          data: dados.conteudo
        }
      })
    }

    // Prompt de extração
    const prompt = `Extraia dados financeiros deste ${tipoDocumento}.

CATEGORIAS DISPONÍVEIS:
${CATEGORIAS.join(', ')}

REGRAS:
1. Para cada item/linha encontrada, crie uma transação
2. Valores: sempre em reais (aceitar , ou . como decimal)
3. Data: extrair se visível, senão usar ${hoje}
4. Tipo: "despesa" por padrão (a menos que seja recebimento/receita)
5. Categoria: mapear para categoria disponível
6. Descrição: máx 50 caracteres

CONFIANÇA (0.0-1.0):
- 0.9-1.0: Valores e descrição completamente legíveis
- 0.7-0.8: Alguns dados parcialmente legíveis
- 0.5-0.6: Informações incompletas, requer validação
- <0.5: Muito ilegível, rejeitar

RESPONDA COM JSON:
{
  "transacoes": [
    {
      "tipo": "despesa",
      "valor": 150.00,
      "categoria": "Alimentação",
      "descricao": "Supermercado",
      "data": "${hoje}",
      "confianca_item": 0.95
    }
  ],
  "confianca_geral": 0.90,
  "notas": "Descrição do que foi extraído"
}

${dados.conteudo.length < 500 ? `Conteúdo:\n${dados.conteudo}` : ''}

Responda APENAS com JSON válido.`

    mensageContent.push({
      type: 'text',
      text: prompt
    })

    const response = await client.messages.create({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: mensageContent
        }
      ]
    })

    const content = response.content[0]
    if (content.type !== 'text') {
      throw new Error('Resposta inesperada da IA')
    }

    // Parse JSON
    let jsonText = content.text.trim()
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?$/g, '')

    const result = JSON.parse(jsonText)

    return {
      transacoes: result.transacoes || [],
      confianca: result.confianca_geral || 0.5
    }
  }

  /**
   * Cria sugestões com confiança melhorada por padrões históricos
   */
  private static async gerarSugestoes(
    userId: number,
    transacoes: any[],
    confiancaBase: number,
    tipoDocumento: string
  ): Promise<SuggestedTransaction[]> {
    const suggestions: SuggestedTransaction[] = []

    for (const t of transacoes) {
      let confianca = t.confianca_item || confiancaBase

      // Buscar padrão histórico para essa categoria
      const padrao = await this.buscarPadrao(userId, t.categoria, t.descricao)
      if (padrao) {
        // Aumentar confiança se há padrão histórico
        confianca = Math.min(1, confianca + (padrao.frequencia * 0.05))
      }

      // Só criar sugestão se confiança acima do threshold
      if (confianca >= this.CONFIDENCE_THRESHOLD) {
        suggestions.push({
          tipo: t.tipo || 'despesa',
          valor: Math.abs(parseFloat(String(t.valor).replace(',', '.'))),
          categoria: t.categoria || 'Outros',
          descricao: (t.descricao || '').slice(0, 50),
          data: t.data || format(new Date(), 'yyyy-MM-dd'),
          confianca: Number(confianca.toFixed(2)),
          origem: this.mapearOrigem(tipoDocumento)
        })
      }
    }

    return suggestions
  }

  /**
   * Busca padrão histórico para categoria e descrição
   */
  private static async buscarPadrao(
    userId: number,
    categoria: string,
    descricao: string
  ): Promise<any | null> {
    try {
      const query = `
        SELECT * FROM learning_patterns 
        WHERE user_id = ? AND categoria = ? 
        AND chave_padrao LIKE ?
        ORDER BY frequencia DESC
        LIMIT 1
      `
      const pattern = db.prepare(query).get(
        userId,
        categoria,
        `%${descricao.slice(0, 10)}%`
      )
      return pattern || null
    } catch (error) {
      console.error('Erro ao buscar padrão:', error)
      return null
    }
  }

  /**
   * Mapeia tipo de documento para origem
   */
  private static mapearOrigem(
    tipoDocumento: string
  ): 'ocr' | 'text' | 'whatsapp' {
    if (tipoDocumento.includes('whatsapp')) return 'whatsapp'
    if (tipoDocumento.includes('imagem') || tipoDocumento.includes('image'))
      return 'ocr'
    return 'text'
  }

  /**
   * Armazena sugestões no banco de dados
   */
  private static async armazenarSugestoes(
    userId: number,
    suggestions: SuggestedTransaction[],
    caminhoArquivo: string,
    tipoDocumento: string
  ): Promise<number> {
    try {
      // Primeiro, registrar upload do documento
      const documentInsert = db.prepare(`
        INSERT INTO document_uploads 
        (user_id, nome_arquivo, tipo_documento, caminho_arquivo, status, sugestoes_geradas)
        VALUES (?, ?, ?, ?, ?, ?)
      `)

      const nomeArquivo = path.basename(caminhoArquivo)
      const info = documentInsert.run(
        userId,
        nomeArquivo,
        tipoDocumento,
        caminhoArquivo,
        'sucesso',
        suggestions.length
      )

      const documentId = Number(info.lastInsertRowid)

      // Agora inserir sugestões
      const suggestionInsert = db.prepare(`
        INSERT INTO suggestions 
        (user_id, document_id, tipo, valor, categoria, descricao, confianca, dados_originais)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)

      for (const s of suggestions) {
        suggestionInsert.run(
          userId,
          documentId,
          s.tipo,
          s.valor,
          s.categoria,
          s.descricao,
          s.confianca,
          JSON.stringify(s)
        )
      }

      return documentId
    } catch (error) {
      console.error('Erro ao armazenar sugestões:', error)
      throw error
    }
  }

  /**
   * Atualiza padrões de aprendizado baseado em sugestões
   */
  private static async atualizarPadroes(
    userId: number,
    suggestions: SuggestedTransaction[]
  ): Promise<void> {
    try {
      for (const s of suggestions) {
        const chavePadrao = s.descricao.slice(0, 10)

        const query = `
          INSERT INTO learning_patterns 
          (user_id, categoria, chave_padrao, padroes_json, frequencia, acuracia)
          VALUES (?, ?, ?, ?, 1, ?)
          ON CONFLICT(user_id, categoria, chave_padrao) DO UPDATE SET
            frequencia = frequencia + 1,
            acuracia = MAX(acuracia, excluded.acuracia),
            ultima_atualizacao = CURRENT_TIMESTAMP
        `

        db.prepare(query).run(
          userId,
          s.categoria,
          chavePadrao,
          JSON.stringify({ descricao: s.descricao, origem: s.origem }),
          s.confianca
        )
      }
    } catch (error) {
      console.error('Erro ao atualizar padrões:', error)
      // Não lance erro para não interromper o fluxo
    }
  }

  /**
   * Busca sugestões pendentes para um usuário
   */
  static async buscarSugestoesPendentes(userId: number): Promise<any[]> {
    try {
      const query = `
        SELECT 
          s.*,
          d.nome_arquivo,
          d.tipo_documento
        FROM suggestions s
        LEFT JOIN document_uploads d ON s.document_id = d.id
        WHERE s.user_id = ? AND s.status = 'pendente'
        ORDER BY s.confianca DESC, s.criada_em DESC
        LIMIT 50
      `
      return db.prepare(query).all(userId)
    } catch (error) {
      console.error('Erro ao buscar sugestões pendentes:', error)
      return []
    }
  }

  /**
   * Aprova uma sugestão e cria a transação
   */
  static async aprovarSugestao(
    userId: number,
    sugestaoId: number
  ): Promise<number> {
    try {
      // 1. Obter sugestão
      const suggestion = db
        .prepare('SELECT * FROM suggestions WHERE id = ? AND user_id = ?')
        .get(sugestaoId, userId) as any

      if (!suggestion) {
        throw new Error('Sugestão não encontrada')
      }

      // 2. Criar transação
      const transactionInsert = db.prepare(`
        INSERT INTO transactions 
        (user_id, tipo, valor, categoria, descricao, data)
        VALUES (?, ?, ?, ?, ?, ?)
      `)

      const result = transactionInsert.run(
        userId,
        suggestion.tipo,
        suggestion.valor,
        suggestion.categoria,
        suggestion.descricao,
        suggestion.data
      )

      const transactionId = Number(result.lastInsertRowid)

      // 3. Atualizar status de sugestão
      db.prepare('UPDATE suggestions SET status = ?, processada_em = CURRENT_TIMESTAMP WHERE id = ?').run(
        'aprovado',
        sugestaoId
      )

      // 4. Atualizar padrão de acuracia
      if (suggestion.data) {
        const chavePadrao = suggestion.descricao.slice(0, 10)
        db.prepare(`
          UPDATE learning_patterns 
          SET acuracia = acuracia + 0.01
          WHERE user_id = ? AND categoria = ? AND chave_padrao = ?
        `).run(userId, suggestion.categoria, chavePadrao)
      }

      return transactionId
    } catch (error) {
      console.error('Erro ao aprovar sugestão:', error)
      throw error
    }
  }

  /**
   * Rejeita uma sugestão
   */
  static async rejeitarSugestao(
    userId: number,
    sugestaoId: number,
    motivo?: string
  ): Promise<void> {
    try {
      // 1. Obter sugestão
      const suggestion = db
        .prepare('SELECT * FROM suggestions WHERE id = ? AND user_id = ?')
        .get(sugestaoId, userId) as any

      if (!suggestion) {
        throw new Error('Sugestão não encontrada')
      }

      // 2. Atualizar status
      db.prepare(`
        UPDATE suggestions 
        SET status = ?, processada_em = CURRENT_TIMESTAMP, motivo_rejeicao = ?
        WHERE id = ?
      `).run('rejeitado', motivo || 'Rejeitado pelo usuário', sugestaoId)

      // 3. Reduzir acuracia do padrão
      const chavePadrao = suggestion.descricao.slice(0, 10)
      db.prepare(`
        UPDATE learning_patterns 
        SET acuracia = MAX(0.1, acuracia - 0.05)
        WHERE user_id = ? AND categoria = ? AND chave_padrao = ?
      `).run(userId, suggestion.categoria, chavePadrao)
    } catch (error) {
      console.error('Erro ao rejeitar sugestão:', error)
      throw error
    }
  }

  /**
   * Marca sugestão como duplicada
   */
  static async marcarComoDuplicada(
    userId: number,
    sugestaoId: number
  ): Promise<void> {
    try {
      db.prepare(`
        UPDATE suggestions 
        SET status = ?, processada_em = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run('duplicado', sugestaoId)
    } catch (error) {
      console.error('Erro ao marcar como duplicada:', error)
      throw error
    }
  }
}
