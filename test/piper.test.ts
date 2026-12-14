// Checks what can be checked of Piper without installing it (`main/piper.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { piperState, readWithPiper, writtenFile } from '../src/main/piper'

test('the files Piper wrote are read from its log, in order, and nothing else', () => {
  assert.equal(writtenFile('INFO:__main__:Wrote /tmp/fioca-voce-1/469412000.wav'), '/tmp/fioca-voce-1/469412000.wav')
  assert.equal(writtenFile('C:\\Temp\\x INFO:__main__:Wrote C:\\Temp\\a b\\1.wav\r'), 'C:\\Temp\\a b\\1.wav')
  assert.equal(writtenFile('DEBUG:piper:loading model'), null)
})

test('without Piper on disk the screen is told to use its own voice', async () => {
  assert.equal(piperState().installed, false)
  assert.equal(await readWithPiper(['Ciao.'], 'it'), false)
})
