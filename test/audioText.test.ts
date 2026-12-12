import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAudioOutput } from '../src/main/audioText'

test('parseAudioOutput reads the transcript line', () => {
  assert.deepEqual(parseAudioOutput('{"text":"ciao a tutti"}\n{"end":true}\n'), { text: 'ciao a tutti' })
})

test('parseAudioOutput reports the reasons the helper gives', () => {
  assert.deepEqual(parseAudioOutput('{"error":"model-missing"}\n'), { error: 'model-missing' })
  assert.deepEqual(parseAudioOutput('{"error":"unsupported"}\n'), { error: 'unsupported' })
})

test('parseAudioOutput fails on noise and empty output', () => {
  assert.deepEqual(parseAudioOutput(''), { error: 'failed' })
  assert.deepEqual(parseAudioOutput('not json\n{"error":"weird"}\n'), { error: 'failed' })
})
