import Anthropic from '@anthropic-ai/sdk'
import { TransactionCreate, ChatResponse } from '@/types'
import { format } from 'date-fns'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || ''
})

// Categorias disponíveis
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

export async function processarMensagem(
  mensagem: string,
  historicoRecente: Partial<TransactionCreate>[] = []
): Promise<ChatResponse> {
  
  const hoje = format(new Date(), 'yyyy-MM-dd')
  const ontem = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd')
  
  // Contexto mínimo do histórico (para aprender padrões do usuário)
  const contextoHistorico = historicoRecente.length > 0
    ? `\n\nÚLTIMOS REGISTROS DO USUÁRIO:\n${historicoRecente.map(t => 
        `- ${t.categoria}: R$ ${t.valor} (${t.tipo})`
      ).join('\n')}`
    : ''
  
  const prompt = `Extraia transações financeiras desta mensagem em português do Brasil.

CATEGORIAS DISPONÍVEIS:
${CATEGORIAS.join(', ')}

REGRAS DE EXTRAÇÃO:
1. Valor: sempre em reais (aceitar vírgula ou ponto como decimal)
2. Data:
   - "hoje" = ${hoje}
   - "ontem" = ${ontem}
   - "dia X" ou "dia X/Y" = usar o dia mencionado do mês/ano atual
   - Se não mencionado = ${hoje}
3. Tipo: 
   - Verbos de gasto (paguei, gastei, comprei, saiu, paguei) = "despesa"
   - Verbos de ganho (recebi, ganhei, entrou) = "receita"
4. Categoria: mapear para uma das categorias disponíveis acima
   - Mercado, supermercado, feira = Alimentação
   - Aluguel, condomínio, luz, água, internet = Moradia
   - Uber, gasolina, ônibus = Transporte
   - Farmácia, médico, consulta = Saúde
   - Cinema, Netflix, viagem = Lazer
   - Salário, pagamento = Salário
   - Freelance, freela = Freelance
   - Se não se encaixar em nenhuma = Outros
5. Descrição: resumir em máx 4 palavras o contexto

IMPORTANTE:
- Se a mensagem contiver MÚLTIPLAS transações, retorne todas no array
- A mensagem de confirmação deve ser amigável e resumida
- Use emojis sutis: ✓ para sucesso, 💰 para valores, 📊 para resumos${contextoHistorico}

FORMATO DE SAÍDA (JSON ESTRITO, SEM MARKDOWN):
{
  "transacoes": [
    {
      "tipo": "despesa",
      "valor": 850.00,
      "categoria": "Alimentação",
      "descricao": "Compra mercado",
      "data": "${hoje}"
    }
  ],
  "mensagem": "✓ Registrado: R$ 850 em Alimentação"
}

MENSAGEM DO USUÁRIO:
${mensagem}

Responda APENAS com o JSON, sem explicações adicionais.`

  try {
    const response = await client.messages.create({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 1024,
      temperature: 0.2, // Baixa para respostas consistentes
      messages: [{
        role: 'user',
        content: prompt
      }]
    })

    const content = response.content[0]
    if (content.type !== 'text') {
      throw new Error('Resposta inesperada da IA')
    }

    // Extrair JSON (remover markdown se houver)
    let jsonText = content.text.trim()
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?$/g, '')
    
    const result = JSON.parse(jsonText) as ChatResponse

    // Validação básica
    if (!result.transacoes || !Array.isArray(result.transacoes)) {
      throw new Error('Formato JSON inválido')
    }

    // Normalizar valores
    result.transacoes = result.transacoes.map(t => ({
      ...t,
      valor: Math.abs(parseFloat(String(t.valor).replace(',', '.'))),
      data: t.data || hoje,
      descricao: t.descricao || ''
    }))

    // Se não tiver mensagem, criar uma padrão
    if (!result.mensagem) {
      const total = result.transacoes.reduce((sum, t) => sum + t.valor, 0)
      const count = result.transacoes.length
      result.mensagem = count === 1 
        ? `✓ Registrado: R$ ${result.transacoes[0].valor.toFixed(2)} em ${result.transacoes[0].categoria}`
        : `✓ ${count} transações registradas (Total: R$ ${total.toFixed(2)})`
    }

    return result

  } catch (error) {
    console.error('Erro ao processar mensagem com IA:', error)
    
    // Fallback: tentar extrair manualmente valores básicos
    const valorMatch = mensagem.match(/(\d+(?:[,\.]\d+)?)/g)
    if (valorMatch && valorMatch.length > 0) {
      const valor = parseFloat(valorMatch[0].replace(',', '.'))
      
      return {
        transacoes: [{
          tipo: 'despesa',
          valor,
          categoria: 'Outros',
          descricao: mensagem.slice(0, 30),
          data: hoje
        }],
        mensagem: '⚠️ Registrado em "Outros". Edite se necessário.',
        insights: ['Não consegui identificar a categoria. Por favor, seja mais específico.']
      }
    }

    throw new Error('Não foi possível processar a mensagem. Tente ser mais específico com valores e descrições.')
  }
}

// Gerar insights básicos baseado no resumo
export function gerarInsights(
  summary: { receitas: number; despesas: number; saldo: number },
  transacaoAtual: TransactionCreate
): string[] {
  const insights: string[] = []
  
  // Saldo negativo
  if (summary.saldo < 0) {
    insights.push(`⚠️ Atenção: Suas despesas estão R$ ${Math.abs(summary.saldo).toFixed(2)} acima das receitas este mês`)
  }
  
  // Saldo positivo e bom
  if (summary.saldo > 1000) {
    insights.push(`🎉 Parabéns! Você economizou R$ ${summary.saldo.toFixed(2)} este mês`)
  }
  
  // Despesa alta individual
  if (transacaoAtual.tipo === 'despesa' && transacaoAtual.valor > 500) {
    insights.push(`💡 Esta é uma despesa alta. Certifique-se de que está dentro do planejado.`)
  }
  
  return insights
}

// Processar mensagem com arquivo (OCR via Claude Vision)
export async function processarMensagemComVisao(
  urlArquivo: string,
  tipoArquivo: string,
  mensagem: string = '',
  historicoRecente: Partial<TransactionCreate>[] = []
): Promise<ChatResponse> {
  
  const hoje = format(new Date(), 'yyyy-MM-dd')
  
  const contextoHistorico = historicoRecente.length > 0
    ? `\n\nÚLTIMOS REGISTROS DO USUÁRIO:\n${historicoRecente.map(t => 
        `- ${t.categoria}: R$ ${t.valor} (${t.tipo})`
      ).join('\n')}`
    : ''

  // Diferentes prompts para diferentes tipos de arquivo
  let conteudoVisao: any = null
  let prompt = ''

  if (tipoArquivo.includes('image')) {
    // Para imagens, usar URL com data:image
    conteudoVisao = {
      type: 'image',
      source: {
        type: 'url',
        url: urlArquivo // Espera ser uma URL pública ou data:image
      }
    }
    
    prompt = `Analise esta imagem de nota fiscal ou recibo financeiro e extraia as transações.

CATEGORIAS DISPONÍVEIS:
${CATEGORIAS.join(', ')}

INSTRUÇÕES:
1. Extraia todos os valores visíveis na imagem
2. Identifique o descrição/nome do estabelecimento
3. Determine a categoria apropriada
4. Tente extrair a data se visível (formato DD/MM/YYYY ou DD/MM)
5. Assuma que é uma DESPESA a menos que claramente indicado como recebimento

IMPORTANTE:
- Se a imagem for ilegível, avise o usuário
- Retorne apenas transações validadas e claras
- Erros de OCR são compreensíveis, mas tente ao máximo ser preciso

FORMATO DE SAÍDA (JSON ESTRITO):
{
  "transacoes": [
    {
      "tipo": "despesa",
      "valor": 100.00,
      "categoria": "Alimentação",
      "descricao": "Nome do local",
      "data": "${hoje}"
    }
  ],
  "mensagem": "✓ Extraído da imagem: R$ 100 em Alimentação"
}

Mensagem adicional do usuário (se houver): ${mensagem}${contextoHistorico}

Responda APENAS com o JSON, sem explicações adicionais.`

  } else if (tipoArquivo.includes('pdf')) {
    // Para PDFs, precisaríamos de mais processamento
    prompt = `Este é um arquivo PDF. Infelizmente, o processamento de PDFs complexos não é totalmente suportado ainda.
Por favor, tire uma foto da página relevante (JPG ou PNG) e envie a imagem, ou copie e cole o conteúdo do texto.

FORMATO DE SAÍDA:
{
  "transacoes": [],
  "mensagem": "⚠️ PDFs não são totalmente suportados. Envie uma foto (JPG/PNG) da nota ou copie o texto."
}`
  } else {
    throw new Error('Tipo de arquivo não suportado')
  }

  try {
    const messageContent: any[] = [
      conteudoVisao && tipoArquivo.includes('image') ? conteudoVisao : null,
      {
        type: 'text',
        text: prompt
      }
    ].filter(Boolean)

    const response = await client.messages.create({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: messageContent
        }
      ]
    })

    const content = response.content[0]
    if (content.type !== 'text') {
      throw new Error('Resposta inesperada da IA')
    }

    // Extrair JSON
    let jsonText = content.text.trim()
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?$/g, '')
    
    const result = JSON.parse(jsonText) as ChatResponse

    // Validação
    if (!result.transacoes || !Array.isArray(result.transacoes)) {
      return {
        transacoes: [],
        mensagem: result.mensagem || '⚠️ Não foi possível extrair transações da imagem. Tente uma foto mais clara.'
      }
    }

    // Normalizar valores
    result.transacoes = result.transacoes.map(t => ({
      ...t,
      valor: Math.abs(parseFloat(String(t.valor).replace(',', '.'))),
      data: t.data || hoje,
      descricao: (t.descricao || '').slice(0, 50) // Limitar descrição
    }))

    return result

  } catch (error) {
    console.error('Erro ao processar arquivo com IA:', error)
    throw new Error('Erro ao processar a imagem. Tente uma foto mais clara ou envie a informação em texto.')
  }
}
