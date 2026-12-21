// The signature kept for the next time (`main/keptSignature.ts`): locked, beside the data and not in it.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { app } from 'electron'
import {
  forgetSender,
  forgetSignature,
  keepSender,
  keepSignature,
  keptSender,
  keptSignature
} from '../src/main/keptSignature'

const IMAGE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'
const file = () => join(app.getPath('userData'), 'firma.bin')

test('is kept locked, read back, and forgotten', () => {
  assert.equal(keptSignature(), null)
  assert.equal(keepSignature(IMAGE), true)
  assert.equal(keptSignature(), IMAGE)
  assert.ok(!readFileSync(file(), 'utf8').includes('base64'))
  forgetSignature()
  assert.equal(existsSync(file()), false)
  assert.equal(keptSignature(), null)
})

test('only a PNG is kept, and a file this computer cannot open counts as none', () => {
  assert.equal(keepSignature('data:text/html;base64,AAAA'), false)
  assert.equal(keepSignature(undefined), false)
  assert.equal(existsSync(file()), false)
  writeFileSync(file(), 'rovinata')
  assert.equal(keptSignature(), null)
})

test('the sender of the letters is kept locked too, in its own file', () => {
  assert.equal(keptSender(), null)
  assert.equal(keepSender('Mario Rossi\nVia Garibaldi 8'), true)
  assert.equal(keptSender(), 'Mario Rossi\nVia Garibaldi 8')
  assert.ok(!readFileSync(join(app.getPath('userData'), 'mittente.bin'), 'utf8').includes('Garibaldi'))
  assert.equal(keptSignature(), null)
  for (const bad of ['', '  ', 'x'.repeat(2000), null, {}]) assert.equal(keepSender(bad), false)
  forgetSender()
  assert.equal(keptSender(), null)
})
