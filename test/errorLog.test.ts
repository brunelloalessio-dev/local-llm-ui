// The error log kept on the computer (`main/errorLog.ts`, `shared/errorLog.ts`): cleaned, on disk, cleared.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import { clearErrors, recentErrors, recordError } from '../src/main/errorLog'
import { readErrorLog } from '../src/shared/errorLog'
import { ERROR_LOG_MAX } from '../src/shared/limits'

test('an error is cleaned, kept newest first and written next to the chats', () => {
  clearErrors()
  recordError('modello', 'fetch http://192.168.1.4:11434/api failed')
  recordError('ricerca', 'timeout')
  assert.deepEqual(
    recentErrors().map((entry) => [entry.fonte, entry.testo]),
    [
      ['ricerca', 'timeout'],
      ['modello', 'fetch [address] failed']
    ]
  )
  const stored = readErrorLog(JSON.parse(readFileSync(join(app.getPath('userData'), 'error-log.json'), 'utf8')))
  assert.equal(stored.length, 2)
  assert.deepEqual(clearErrors(), [])
  assert.deepEqual(recentErrors(), [])
})

test('a log read back is checked line by line and cleaned again', () => {
  const read = readErrorLog([
    { quando: '2026-12-16T07:00:00.000Z', fonte: 'modello', testo: 'key sk-abcdefghijklmnop leaked' },
    { quando: 'ieri', fonte: 'modello', testo: 'x' },
    { quando: '2026-12-16T07:00:00.000Z', fonte: 'altro', testo: 'x' },
    'nonsense'
  ])
  assert.deepEqual(read, [{ quando: '2026-12-16T07:00:00.000Z', fonte: 'modello', testo: 'key [key] leaked' }])
  const many = Array.from({ length: ERROR_LOG_MAX + 9 }, () => ({
    quando: '2026-12-16T07:00:00Z',
    fonte: 'ricerca',
    testo: 'e'
  }))
  assert.equal(readErrorLog(many).length, ERROR_LOG_MAX)
  assert.deepEqual(readErrorLog({}), [])
})
