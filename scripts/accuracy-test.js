const fs = require('fs/promises')
const path = require('path')
const db = require('../src/lib/db')
const { DocumentProcessor } = require('../src/lib/document-processor')
const crypto = require('crypto')

async function setupTestUser() {
  try {
    const email = `test-accuracy-${crypto.randomBytes(4).toString('hex')}@test.com`
    const hashedPassword = crypto.randomBytes(60).toString('hex')
    
    const result = db.prepare(`
      INSERT INTO users (email, senha)
      VALUES (?, ?)
    `).run(email, hashedPassword)

    return Number(result.lastInsertRowid)
  } catch (error) {
    console.error('Erro ao criar usuário de teste:', error)
    throw error
  }
}

async function getTestFiles() {
  const testDataDir = path.join(__dirname, 'test-data')
  try {
    const files = await fs.readdir(testDataDir)
    return files
      .filter(f => f.endsWith('.txt'))
      .map(f => path.join(testDataDir, f))
  } catch (error) {
    console.error('Erro ao ler pasta de teste:', error)
    return []
  }
}

async function runAccuracyTest() {
  console.log('🚀 Iniciando teste de acurácia do DocumentProcessor...\n')

  try {
    // 1. Setup
    console.log('📋 Preparando ambiente...')
    const userId = await setupTestUser()
    console.log(`✅ Usuário de teste criado: ID ${userId}\n`)

    // 2. Obter arquivos de teste
    const testFiles = await getTestFiles()
    if (testFiles.length === 0) {
      console.error('❌ Nenhum arquivo de teste encontrado em scripts/test-data')
      return
    }

    console.log(`📄 Encontrados ${testFiles.length} arquivos para testar\n`)

    // 3. Processar cada arquivo
    const results: TestResult[] = []
    let totalProcessingTime = 0

    for (const filePath of testFiles) {
      const fileName = path.basename(filePath)
      const startTime = Date.now()

      try {
        console.log(`⏳ Processando: ${fileName}...`)

        const result = await DocumentProcessor.processarDocumento(
          userId,
          filePath,
          'documento-teste'
        )

        const processingTime = Date.now() - startTime
        totalProcessingTime += processingTime

        const confidenceScores = result.suggestions.map(s => s.confianca)
        const categories = result.suggestions.reduce(
          (acc, s) => {
            acc[s.categoria] = (acc[s.categoria] || 0) + 1
            return acc
          },
          {} as Record<string, number>
        )

        const testResult: TestResult = {
          fileName,
          success: true,
          totalSuggestions: result.suggestions.length,
          confidenceScores,
          averageConfidence:
            confidenceScores.length > 0
              ? confidenceScores.reduce((a, b) => a + b, 0) / confidenceScores.length
              : 0,
          rejectedCount: 0,
          categories,
          processingTime
        }

        results.push(testResult)

        console.log(
          `   ✅ ${result.suggestions.length} sugestões | ` +
          `Confiança média: ${testResult.averageConfidence.toFixed(2)} | ` +
          `Tempo: ${processingTime}ms`
        )
      } catch (error) {
        console.log(`   ❌ Erro: ${error instanceof Error ? error.message : String(error)}`)

        results.push({
          fileName,
          success: false,
          totalSuggestions: 0,
          confidenceScores: [],
          averageConfidence: 0,
          rejectedCount: 0,
          categories: {},
          processingTime: Date.now() - startTime,
          error: error instanceof Error ? error.message : String(error)
        })
      }
    }

    // 4. Gerar relatório
    console.log('\n' + '='.repeat(70))
    console.log('📊 RELATÓRIO DE ACURÁCIA')
    console.log('='.repeat(70) + '\n')

    const successful = results.filter(r => r.success).length
    const failed = results.filter(r => !r.success).length
    const allSuggestions = results.reduce((sum, r) => sum + r.totalSuggestions, 0)
    const allConfidenceScores = results.flatMap(r => r.confidenceScores)
    const averageConfidence =
      allConfidenceScores.length > 0
        ? allConfidenceScores.reduce((a, b) => a + b, 0) / allConfidenceScores.length
        : 0

    const rejectedCount = allConfidenceScores.filter(c => c < 0.5).length

    const categoryDistribution = results.reduce(
      (acc, r) => {
        Object.entries(r.categories).forEach(([cat, count]) => {
          acc[cat] = (acc[cat] || 0) + count
        })
        return acc
      },
      {} as Record<string, number>
    )

    const report: AccuracyReport = {
      totalDocuments: results.length,
      successfulProcessed: successful,
      failedProcessed: failed,
      averageConfidence: Number(averageConfidence.toFixed(2)),
      totalSuggestions: allSuggestions,
      rejectionRate: Number((rejectedCount / allConfidenceScores.length).toFixed(2)),
      categoryDistribution,
      processingTimeTotal: totalProcessingTime,
      results
    }

    // Exibir estatísticas
    console.log(`📈 ESTATÍSTICAS GERAIS`)
    console.log(`   Total de documentos: ${report.totalDocuments}`)
    console.log(`   Processados com sucesso: ${report.successfulProcessed} ✅`)
    console.log(`   Falhados: ${report.failedProcessed} ❌`)
    console.log(`   Taxa de sucesso: ${((successful / results.length) * 100).toFixed(1)}%\n`)

    console.log(`💡 SUGESTÕES GERADAS`)
    console.log(`   Total de sugestões: ${report.totalSuggestions}`)
    console.log(`   Média de confiança: ${report.averageConfidence.toFixed(2)}/1.0`)
    console.log(`   Sugestões rejeitadas (<50% confiança): ${rejectedCount}`)
    console.log(`   Taxa de rejeição: ${(report.rejectionRate * 100).toFixed(1)}%\n`)

    console.log(`📂 DISTRIBUIÇÃO POR CATEGORIA`)
    Object.entries(report.categoryDistribution)
      .sort((a, b) => b[1] - a[1])
      .forEach(([cat, count]) => {
        console.log(`   ${cat}: ${count}`)
      })

    console.log(`\n⏱️  PERFORMANCE`)
    console.log(`   Tempo total de processamento: ${report.processingTimeTotal}ms`)
    console.log(`   Tempo médio por documento: ${(report.processingTimeTotal / results.length).toFixed(0)}ms`)

    // Detalhado
    console.log(`\n${'='.repeat(70)}`)
    console.log(`📋 DETALHES DE CADA DOCUMENTO`)
    console.log(`${'='.repeat(70)}\n`)

    results.forEach((result, idx) => {
      console.log(`${idx + 1}. ${result.fileName}`)
      if (result.success) {
        console.log(`   Status: ✅ Sucesso`)
        console.log(`   Sugestões: ${result.totalSuggestions}`)
        console.log(`   Confiança média: ${result.averageConfidence.toFixed(2)}`)
        console.log(`   Categorias: ${Object.keys(result.categories).join(', ') || 'Nenhuma'}`)
        console.log(`   Tempo: ${result.processingTime}ms`)
      } else {
        console.log(`   Status: ❌ Falhou`)
        console.log(`   Erro: ${result.error}`)
      }
      console.log()
    })

    // Salvar relatório em JSON
    const reportPath = path.join(__dirname, 'accuracy-report.json')
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2))
    console.log(`💾 Relatório salvo em: ${reportPath}`)

    // Resumo final
    console.log(`\n${'='.repeat(70)}`)
    console.log(`✨ CONCLUSÕES`)
    console.log(`${'='.repeat(70)}`)
    console.log(`
✓ ${successful}/${results.length} documentos processados com sucesso
✓ ${report.totalSuggestions} sugestões geradas
✓ Confiança média de ${report.averageConfidence.toFixed(0)}% indica ${
      report.averageConfidence > 0.8
        ? '🟢 EXCELENTE'
        : report.averageConfidence > 0.65
          ? '🟡 BOM'
          : '🔴 PRECISA MELHORAR'
    }
✓ Taxa de rejeição de ${(report.rejectionRate * 100).toFixed(1)}% (< 50% confiança)
    `)

    // Recomendações
    if (report.rejectionRate > 0.3) {
      console.log(
        `⚠️  ATENÇÃO: Taxa de rejeição alta (${(report.rejectionRate * 100).toFixed(1)}%). ` +
        `Pode indicar:\n` +
        `   - Documentos com qualidade baixa\n` +
        `   - Prompt do Claude precisa ajuste\n` +
        `   - Threshold de confiança (0.5) muito alto`
      )
    }

    if (report.failedProcessed > 0) {
      console.log(
        `⚠️  ${report.failedProcessed} documento(s) falharam. ` +
        `Verificar erros acima.`
      )
    }

    console.log(
      `\n📚 Próximas ações:\n` +
      `   1. Revisar categorias sugeridas vs esperadas\n` +
      `   2. Testar com mais documentos reais\n` +
      `   3. Ajustar threshold de confiança se necessário\n` +
      `   4. Validar aprendizado de padrões (learning_patterns)\\n`
    )
  } catch (error) {
    console.error('❌ Erro fatal durante teste:', error)
    process.exit(1)
  } finally {
    // Cleanup
    process.exit(0)
  }
}

// Executar
runAccuracyTest()
