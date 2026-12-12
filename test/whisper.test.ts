import assert from 'node:assert/strict'
import { test } from 'node:test'
import { whisperArguments, whisperFiles } from '../src/shared/whisper'

test('the program and the model are found in the folder', () => {
  assert.deepEqual(whisperFiles(['x.txt', 'ggml-small.bin', 'whisper-cli.exe']), {
    program: 'whisper-cli.exe',
    model: 'ggml-small.bin'
  })
  assert.equal(whisperFiles(['whisper-cli.exe']), null)
  assert.equal(whisperFiles(['ggml-small.bin']), null)
})

test('the arguments carry the language and no timestamps', () => {
  assert.deepEqual(whisperArguments('m.bin', 'a.wav', 'it-IT'), [
    '-m',
    'm.bin',
    '-f',
    'a.wav',
    '-l',
    'it',
    '-nt',
    '-np'
  ])
})
