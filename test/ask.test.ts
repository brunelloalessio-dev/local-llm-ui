// One question from a shortcut (`shared/requests.ts`, `shared/accessCode.ts`, `main/ask.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createService } from '../src/main/service'
import { loadStore } from '../src/main/store'
import { tokenFromAccess } from '../src/shared/accessCode'
import { ASK_TEXT_MAX } from '../src/shared/limits'
import { receivedAsk } from '../src/shared/requests'
import type { AskResult } from '../src/shared/types'

loadStore()
const service = createService(() => {})

test('a question is kept, and an empty or huge one is refused before the model', async () => {
  assert.deepEqual(receivedAsk({ text: '  ciao  ' }), { text: 'ciao' })
  assert.deepEqual(receivedAsk({}), { errore: 'vuoto' })
  assert.deepEqual(receivedAsk({ text: '   ' }), { errore: 'vuoto' })
  assert.deepEqual(receivedAsk({ text: 3 }), { errore: 'vuoto' })
  assert.deepEqual(receivedAsk({ text: 'x'.repeat(ASK_TEXT_MAX + 1) }), { errore: 'lungo' })
  assert.deepEqual(receivedAsk({ text: 'x'.repeat(ASK_TEXT_MAX) }), { text: 'x'.repeat(ASK_TEXT_MAX) })
  const empty = (await service.chiedi({}, { remoto: true })) as AskResult
  const long = (await service.chiedi({ text: 'x'.repeat(ASK_TEXT_MAX + 5) }, { remoto: true })) as AskResult
  assert.equal(empty.ok, false)
  assert.equal(long.ok, false)
  assert.equal('chatId' in empty, false)
})

test('the piece after accesso= is the same code the phone already uses', () => {
  const token = 'abcdefghijklmnopqrstuv'
  const payload = Buffer.from(JSON.stringify({ url: 'http://lume.local:8787', token })).toString('base64url')
  assert.equal(tokenFromAccess(payload), token)
  assert.equal(tokenFromAccess('non-è-un-link'), null)
  assert.equal(tokenFromAccess(Buffer.from('{}').toString('base64url')), null)
})
