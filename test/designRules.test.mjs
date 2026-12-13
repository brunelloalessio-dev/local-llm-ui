import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bareIconButtons, designBreaks } from '../scripts/designRules.mjs'

const FILE = 'src/renderer/src/components/chat/Bar.tsx'

test('faded text stops the check, explanations and placeholders pass', () => {
  assert.equal(designBreaks(FILE, ['<p className="text-white/50">x</p>']).length, 1)
  assert.deepEqual(designBreaks(FILE, ['<p className="text-white/70 placeholder:text-white/50">x</p>']), [])
  assert.deepEqual(designBreaks(FILE, ['<button className="disabled:text-white/35">x</button>']), [])
})

test('a hand-made modal and a small chip stop the check', () => {
  assert.equal(designBreaks(FILE, ['<div aria-modal="true">']).length, 1)
  assert.equal(designBreaks(FILE, ['<button className="rounded-full px-3 py-1 text-xs">Sì</button>']).length, 1)
  assert.deepEqual(designBreaks(FILE, ['<span className="rounded-full px-2 text-micro">3</span>']), [])
})

test('an icon alone in a button needs a tooltip', () => {
  const bare = '<button aria-label={name} onClick={() => close()}>\n  <X size={16} />\n</button>'
  assert.equal(bareIconButtons(bare), 1)
  assert.equal(bareIconButtons(`<Hint text={name}>\n${bare}\n</Hint>`), 0)
  assert.equal(bareIconButtons('<button>\n  {label}\n  <ChevronDown size={12} />\n</button>'), 0)
})
