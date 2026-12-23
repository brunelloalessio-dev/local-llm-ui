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
  assert.equal(designBreaks(FILE, ['<button className="rounded-full px-3 py-1 text-xs">{yes}</button>']).length, 1)
  assert.deepEqual(designBreaks(FILE, ['<span className="rounded-full px-2 text-micro">3</span>']), [])
})

test('an icon alone in a button needs a tooltip', () => {
  const bare = '<button aria-label={name} onClick={() => close()}>\n  <X size={16} />\n</button>'
  assert.equal(bareIconButtons(bare), 1)
  assert.equal(bareIconButtons(`<Hint text={name}>\n${bare}\n</Hint>`), 0)
  assert.equal(bareIconButtons('<button>\n  {label}\n  <ChevronDown size={12} />\n</button>'), 0)
})

test('a btn without a colour class stops the check, the four colours pass', () => {
  assert.equal(designBreaks(FILE, ['<button className="btn">{close}</button>']).length, 1)
  assert.equal(designBreaks(FILE, ["<button className={`btn ${on ? 'a' : 'b'}`}>x</button>"]).length, 1)
  for (const colour of ['btn-solid', 'btn-outline', 'btn-ghost', 'btn-icon'])
    assert.deepEqual(designBreaks(FILE, [`<button className="btn ${colour}">x</button>`]), [])
  // A variable or a word that only contains the letters is not a class.
  assert.deepEqual(designBreaks(FILE, ['const btn = document.querySelector(button)']), [])
  assert.deepEqual(designBreaks(FILE, ['<div className="btn-lg-wrapper">x</div>']), [])
})

test('words written in a component stop the check, those of the languages pass', () => {
  assert.equal(designBreaks(FILE, ['        <span>Chat eliminata</span>']).length, 1)
  assert.equal(designBreaks(FILE, ['        Aggiorna la pagina']).length, 1)
  assert.deepEqual(designBreaks(FILE, ['<span>{words.deleted}</span>', '<span>Fioca</span>', '  Settings']), [])
  assert.deepEqual(designBreaks(FILE, ['<kbd>Enter</kbd>', '<span>Ollama</span>', '        Ollama Cloud']), [])
  assert.equal(designBreaks(FILE, ['<p>Ollama non risponde</p>']).length, 1)
  assert.deepEqual(designBreaks(FILE, ['  run: () => Promise<McpServerView[]>', 'type A = Promise<Result | null>']), [])
})
