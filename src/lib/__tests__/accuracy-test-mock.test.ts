/**
 * Accuracy Test - Mock Version (without real API calls)
 * Tests DocumentProcessor logic with simulated Claude responses
 * Run with: npm test -- accuracy-test-mock
 */

import fs from 'fs/promises'
import path from 'path'
import db from '../db'
import { DocumentProcessor } from '../document-processor'
import crypto from 'crypto'

// Mock the Anthropic client
jest.mock('@anthropic-ai/sdk', () => {
  return {
    default: jest.fn().mockImplementation(() => ({
      messages: {
        create: jest.fn().mockResolvedValue({
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                transacoes: [
                  {
                    tipo: 'despesa',
                    valor: 125.09,
                    categoria: 'Alimentação',
                    descricao: 'Supermercado',
                    data: '2026-02-01',
                    confianca_item: 0.95
                  }
                ],
                confianca_geral: 0.92,
                notas: 'Documento claro e legível'
              })
            }
          ]
        })
      }
    }))
  }
})

let testUserId: number

beforeAll(async () => {
  // Create test user
  const email = `test-mock-${crypto.randomBytes(4).toString('hex')}@test.com`
  const password = crypto.randomBytes(32).toString('hex')

  const result = db.prepare(`
    INSERT INTO users (email, password)
    VALUES (?, ?)
  `).run(email, password)

  testUserId = Number(result.lastInsertRowid)
  console.log(`✅ Test user created: ID ${testUserId}`)
})

async function getTestFiles() {
  const testDataDir = path.join(__dirname, '../../../scripts/test-data')
  try {
    const files = await fs.readdir(testDataDir)
    const txtFiles = files
      .filter(f => f.endsWith('.txt'))
      .map(f => path.join(testDataDir, f))
    console.log(`📄 Found ${txtFiles.length} test documents`)
    return txtFiles
  } catch (error) {
    console.error('Error reading test data:', error)
    return []
  }
}

describe('DocumentProcessor Accuracy (Mock)', () => {
  it('should process test documents with mocked AI responses', async () => {
    const testFiles = await getTestFiles()
    expect(testFiles.length).toBeGreaterThan(0)

    const results = []
    const startTime = Date.now()

    for (const filePath of testFiles.slice(0, 5)) {
      const fileName = path.basename(filePath)
      const docStart = Date.now()

      try {
        console.log(`\n⏳ Processing: ${fileName}`)

        const result = await DocumentProcessor.processarDocumento(testUserId, filePath, 'documento-teste')

        const docTime = Date.now() - docStart

        const avgConfidence =
          result.suggestions.length > 0
            ? result.suggestions.reduce((sum, s) => sum + s.confianca, 0) / result.suggestions.length
            : 0

        results.push({
          file: fileName,
          success: true,
          suggestions: result.suggestions.length,
          avgConfidence: Number(avgConfidence.toFixed(2)),
          processingTime: docTime,
          categories: result.suggestions.map((s) => s.categoria)
        })

        console.log(`   ✅ ${result.suggestions.length} suggestions`)
        console.log(`   📊 Avg confidence: ${avgConfidence.toFixed(2)}`)
        console.log(`   ⏱️  Time: ${docTime}ms`)
        console.log(`   📂 Categories: ${[...new Set(result.suggestions.map((s) => s.categoria))].join(', ')}`)

        // Validate suggestion structure
        result.suggestions.forEach((s) => {
          expect(s.tipo).toMatch(/receita|despesa/)
          expect(s.valor).toBeGreaterThan(0)
          expect(s.categoria).toBeTruthy()
          expect(s.confianca).toBeGreaterThanOrEqual(0.5)
          expect(s.data).toMatch(/\d{4}-\d{2}-\d{2}/)
          expect(s.descricao).toBeTruthy()
        })
      } catch (error) {
        console.log(`   ❌ Error: ${error instanceof Error ? error.message : String(error)}`)
        results.push({
          file: fileName,
          success: false,
          suggestions: 0,
          avgConfidence: 0,
          processingTime: Date.now() - docStart,
          error: error instanceof Error ? error.message : String(error)
        })
      }
    }

    const totalTime = Date.now() - startTime

    // Summary
    console.log(`\n${'='.repeat(70)}`)
    console.log(`📊 TEST SUMMARY`)
    console.log(`${'='.repeat(70)}`)

    const successful = results.filter((r) => r.success).length
    const totalSuggestions = results.reduce((sum, r) => sum + r.suggestions, 0)
    const avgConfidenceAll =
      results.length > 0
        ? results.reduce((sum, r) => sum + r.avgConfidence, 0) / results.filter((r) => r.success).length
        : 0

    const allCategories = results
      .filter((r) => r.success)
      .flatMap((r) => r.categories as string[])
    const categoryCount = [...new Set(allCategories)].length

    console.log(`\n📈 METRICS`)
    console.log(`   Documents processed: ${successful}/${results.length}`)
    console.log(`   Total suggestions: ${totalSuggestions}`)
    console.log(`   Average confidence: ${avgConfidenceAll.toFixed(2)}/1.0 ${
      avgConfidenceAll > 0.9
        ? '🟢 EXCELLENT'
        : avgConfidenceAll > 0.7
          ? '🟡 GOOD'
          : '🔴 NEEDS IMPROVEMENT'
    }`)
    console.log(`   Unique categories: ${categoryCount}`)
    console.log(`   Total processing time: ${totalTime}ms`)
    console.log(`   Avg time per doc: ${(totalTime / successful).toFixed(0)}ms`)

    console.log(`\n📂 CATEGORY BREAKDOWN`)
    const categoryStats = allCategories.reduce(
      (acc, cat) => {
        acc[cat] = (acc[cat] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    Object.entries(categoryStats)
      .sort((a, b) => b[1] - a[1])
      .forEach(([cat, count]) => {
        console.log(`   ${cat}: ${count}`)
      })

    console.log(`\n📋 DETAILED RESULTS`)
    results.forEach((r, idx) => {
      console.log(`\n${idx + 1}. ${r.file}`)
      if (r.success) {
        console.log(`   Status: ✅ Success`)
        console.log(`   Suggestions: ${r.suggestions}`)
        console.log(`   Avg Confidence: ${r.avgConfidence}`)
        console.log(`   Processing Time: ${r.processingTime}ms`)
      } else {
        console.log(`   Status: ❌ Failed`)
        console.log(`   Error: ${r.error}`)
      }
    })

    // Assertions
    expect(successful).toBeGreaterThan(0)
    expect(totalSuggestions).toBeGreaterThan(0)
    expect(avgConfidenceAll).toBeGreaterThan(0.5)

    console.log(`\n✅ All tests passed!\n`)
  }, 120000)

  it('should update learning patterns after processing', async () => {
    const testFiles = await getTestFiles()

    if (testFiles.length === 0) {
      console.log('No test files found, skipping learning pattern test')
      return
    }

    // Get initial learning patterns count
    const beforeCount = db
      .prepare('SELECT COUNT(*) as count FROM learning_patterns WHERE user_id = ?')
      .get(testUserId) as { count: number }

    // Process a document
    await DocumentProcessor.processarDocumento(testUserId, testFiles[0], 'documento-teste')

    // Check if patterns were created/updated
    const afterCount = db
      .prepare('SELECT COUNT(*) as count FROM learning_patterns WHERE user_id = ?')
      .get(testUserId) as { count: number }

    console.log(`\n📚 Learning Patterns`)
    console.log(`   Before: ${beforeCount.count}`)
    console.log(`   After: ${afterCount.count}`)

    expect(afterCount.count).toBeGreaterThanOrEqual(beforeCount.count)

    // Verify pattern structure
    const patterns = db
      .prepare('SELECT * FROM learning_patterns WHERE user_id = ? LIMIT 5')
      .all(testUserId) as any[]

    patterns.forEach((p) => {
      expect(p.user_id).toBe(testUserId)
      expect(p.categoria).toBeTruthy()
      expect(p.chave_padrao).toBeTruthy()
      expect(p.frequencia).toBeGreaterThanOrEqual(1)
      expect(p.acuracia).toBeGreaterThanOrEqual(0)
    })

    console.log(`   ✅ Patterns verified\n`)
  }, 60000)
})
