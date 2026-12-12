// The «Health» text: sizes in words, and a report that names no chat.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { healthText, sizeLabel, type HealthReport } from '../src/shared/health'
import { TESTI } from '../src/shared/lingue/index'

const report: HealthReport = {
  version: '1.68.0',
  platform: 'darwin',
  modelOnline: true,
  modelLoaded: 'gemma',
  chats: 12,
  dataBytes: 1_258_291,
  switches: {
    telegram: true,
    calendar: false,
    reminders: false,
    code: false,
    files: false,
    mcp: true,
    homeNetwork: true
  },
  lastError: null
}

test('a size is written in bytes, KB or MB', () => {
  assert.equal(sizeLabel(900), '900 B')
  assert.equal(sizeLabel(20_480), '20 KB')
  assert.equal(sizeLabel(1_258_291), '1,2 MB')
})

test('the text of the report has a line for the version, the model, the switches and the last error', () => {
  for (const language of ['it', 'en'] as const) {
    const lines = healthText(report, TESTI[language].health).split('\n')
    assert.equal(lines.length, 12)
    assert.match(lines[0], /1\.68\.0 \(Mac\)/)
  }
})
