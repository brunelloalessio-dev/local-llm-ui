import assert from 'node:assert/strict'
import { test } from 'node:test'
import { claimsFileChange, stepsSince, turnWroteFiles } from '../src/shared/codingClaim'

test('a finished file change is noticed, in Italian and in English', () => {
  for (const text of [
    'Ho aggiunto src/a.ts',
    "I've added the helper.",
    'I added a test',
    'I have updated the map',
    'Ho modificato il tipo e ho creato il file.',
    'Ho scritto il file come richiesto.',
    'Ho scritto `src/a.ts`.',
    'I wrote the new file.',
    'Il file è stato modificato.',
    'Il file src/a.ts è stato aggiornato.',
    'The file has been updated.',
    'Ho aggiunto il file.\nNon ho toccato gli altri.'
  ])
    assert.equal(claimsFileChange(text), true, text)
})

test('a denial, a plan and an explanation are not a file change', () => {
  for (const text of [
    'Non ho aggiunto niente.',
    "Non l'ho modificato.",
    "I didn't change it, I only read the file.",
    "I haven't updated it.",
    'Potrei aggiungere un file.',
    'Ho aggiunto una spiegazione qui sotto.',
    "I've added an explanation.",
    'Il file non è stato modificato.',
    'The file has not been changed.',
    'Aggiungerei il controllo.',
    'Ho letto il file e ho scritto una spiegazione.',
    'I wrote an explanation of the function.',
    '```\nho aggiunto src/a.ts\n```\nNiente da cambiare.'
  ])
    assert.equal(claimsFileChange(text), false, text)
})

test('only a file step that succeeded counts as a write', () => {
  assert.equal(turnWroteFiles([{ kind: 'edit', ok: true }]), true)
  assert.equal(turnWroteFiles([{ kind: 'write', ok: false }]), false)
  assert.equal(turnWroteFiles([{ kind: 'command', ok: true }]), false)
  assert.equal(turnWroteFiles([]), false)
})

test('a write still counts after the log has dropped its oldest steps', () => {
  const earlier = { id: 'old', kind: 'edit', ok: true }
  const written = { id: 'now', kind: 'write', ok: true }
  assert.equal(turnWroteFiles(stepsSince([earlier, written], 'old')), true)
  assert.equal(turnWroteFiles(stepsSince([earlier], 'old')), false)
  assert.equal(turnWroteFiles(stepsSince([written], 'gone')), true)
  assert.equal(turnWroteFiles(stepsSince([earlier, written], '')), true)
})
