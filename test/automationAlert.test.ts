// «Only if it changes»: the notification, and who owns the fingerprint.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeAutomation, readyToSave, shouldAnnounce, READY_AUTOMATIONS } from '../src/shared/automations'

const base = { ...READY_AUTOMATIONS[0], dal: 0, esito: undefined }

test('without the choice every run is announced; with it only a different answer is', () => {
  assert.equal(shouldAnnounce({ ...base, answerSignature: 'a' }, 'a'), true)
  assert.equal(shouldAnnounce({ ...base, onlyIfChanged: true }, 'a'), true)
  assert.equal(shouldAnnounce({ ...base, onlyIfChanged: true, answerSignature: 'a' }, 'a'), false)
  assert.equal(shouldAnnounce({ ...base, onlyIfChanged: true, answerSignature: 'a' }, 'b'), true)
})

test('the choice survives the checks, and a screen cannot write the fingerprint', () => {
  assert.equal(normalizeAutomation({ ...base, onlyIfChanged: true })?.onlyIfChanged, true)
  assert.equal(normalizeAutomation({ ...base, onlyIfChanged: 'yes' })?.onlyIfChanged, undefined)
  const saved = { ...base, onlyIfChanged: true, answerSignature: 'real' }
  const now = new Date()
  assert.equal(readyToSave({ ...saved, answerSignature: 'forged' }, saved, now).answerSignature, 'real')
  // A new request starts the comparison again.
  assert.equal(readyToSave({ ...saved, richiesta: 'altra' }, saved, now).answerSignature, undefined)
})
