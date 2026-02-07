/**
 * Accuracy Test - Validates DocumentProcessor suggestions quality
 * Run with: npm test -- accuracy-test.test
 */

import fs from 'fs/promises'
import path from 'path'
import db from '../db'
import { DocumentProcessor } from '../document-processor'
import crypto from 'crypto'

let testUserId: number

beforeAll(async () => {
  // Create test user
  const email = `test-accuracy-${crypto.randomBytes(4).toString('hex')}@test.com`
  const password = crypto.randomBytes(32).toString('hex')

  const result = db.prepare(`
    INSERT INTO users (email, password)
    VALUES (?, ?)
  `).run(email, password)

  testUserId = Number(result.lastInsertRowid)
})

async function getTestFiles() {
  const testDataDir = path.join(__dirname, '../../../scripts/test-data')
  try {
    const files = await fs.readdir(testDataDir)
    return files
      .filter(f => f.endsWith('.txt'))
      .slice(0, 10)
      .map(f => path.join(testDataDir, f))
  } catch (error) {
    return []
  }
}

describe('DocumentProcessor Accuracy', () => {
  it('should process test documents and generate suggestions', async () => {
    const testFiles = await getTestFiles()
    expect(testFiles.length).toBeGreaterThan(0)

    const results = []

    for (const filePath of testFiles.slice(0, 3)) {
      const fileName = path.basename(filePath)
      console.log(`\n📄 Testing: ${fileName}`)

      const result = await DocumentProcessor.processarDocumento(testUserId, filePath, 'documento-teste')

      results.push({
        file: fileName,
        suggestions: result.suggestions.length,
        avgConfidence:
          result.suggestions.length > 0
            ? result.suggestions.reduce((sum, s) => sum + s.confianca, 0) / result.suggestions.length
            : 0
      })

      console.log(`   ✅ ${result.suggestions.length} suggestions | Avg confidence: ${results[results.length - 1].avgConfidence.toFixed(2)}`)

      // Validate suggestions structure
      result.suggestions.forEach(s => {
        expect(s.tipo).toMatch(/receita|despesa/)
        expect(s.valor).toBeGreaterThan(0)
        expect(s.categoria).toBeTruthy()
        expect(s.confianca).toBeGreaterThanOrEqual(0.5)
      })
    }

    // Summary
    const avgConfidenceAll =
      results.reduce((sum, r) => sum + r.avgConfidence, 0) / results.length

    console.log(`\n📊 Summary:`)
    console.log(`   Documents processed: ${results.length}`)
    console.log(`   Average confidence: ${avgConfidenceAll.toFixed(2)}`)
    console.log(`   Total suggestions: ${results.reduce((sum, r) => sum + r.suggestions, 0)}`)

    expect(avgConfidenceAll).toBeGreaterThan(0.5)
  }, 60000)
})
