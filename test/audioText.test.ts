import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAudioOutput, transcribeVoiceNote } from '../src/main/audioText'
import { VOICE_NOTE_MAX } from '../src/shared/limits'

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

test('a voice note of another device is read one at a time, and only if it is a recording', async () => {
  const sound = Buffer.from('OggS…').toString('base64')
  let finish: (answer: { text: string }) => void = () => {}
  const slow = () => new Promise<{ text: string }>((resolve) => (finish = resolve))
  const first = transcribeVoiceNote(sound, 'OPUS', 'it-IT', slow)
  assert.deepEqual(await transcribeVoiceNote(sound, 'opus', 'it-IT', slow), { error: 'busy' })
  finish({ text: 'ciao' })
  assert.deepEqual(await first, { text: 'ciao' })
  // Free again, even after a reader that throws.
  await assert.rejects(transcribeVoiceNote(sound, 'ogg', 'it-IT', () => Promise.reject(new Error('x'))))
  const seen: unknown[] = []
  const quick = (data: unknown, extension: unknown) => (seen.push(data, extension), Promise.resolve({ text: 'sì' }))
  assert.deepEqual(await transcribeVoiceNote(sound, 'ogg', 'it-IT', quick), { text: 'sì' })
  assert.equal(Buffer.from(seen[0] as Uint8Array).toString(), 'OggS…')

  const refused = () => assert.fail('nothing to read')
  for (const [audio, extension] of [
    [sound, 'sh'],
    [sound, '../ogg'],
    ['not base64!', 'ogg'],
    ['', 'ogg'],
    [{}, 'ogg'],
    ['A'.repeat(Math.ceil(VOICE_NOTE_MAX / 3) * 4 + 4), 'ogg']
  ])
    assert.deepEqual(await transcribeVoiceNote(audio, extension, 'it-IT', refused), { error: 'failed' })
})

test('a long meeting is written down to its end', () => {
  const text = 'parola '.repeat(12_000) + 'fine'
  const answer = parseAudioOutput(JSON.stringify({ text }))
  assert.ok('text' in answer && answer.text.endsWith('fine'))
})
