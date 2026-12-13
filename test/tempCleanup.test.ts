import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isFiocaLeftover } from '../src/shared/tempCleanup'

test('only what Fioca made is a leftover', () => {
  for (const name of [
    'fioca-code-ab12',
    'fioca-scan-x',
    'fioca-audio-1',
    'lume-aggiorna.sh',
    'Fioca-2.1.0-arm64.dmg'
  ]) {
    assert.equal(isFiocaLeftover(name), true, name)
  }
  for (const name of ['fioca', 'my-fioca-code-1', 'com.apple.x', 'Fioca-notes.txt', 'fioca-codex']) {
    assert.equal(isFiocaLeftover(name), false, name)
  }
})
