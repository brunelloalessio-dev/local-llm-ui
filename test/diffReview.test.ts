// The doubts of «Rileggi» (`shared/diffReview.ts`): each one is about a row that exists, or it is dropped.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { doubtsQuestion, doubtsRead, doubtsStanding, lineOfRow } from '../src/shared/diffReview'
import { lineDiff } from '../src/shared/lineDiff'

const before = 'export function total(items) {\n  return items.reduce((a, b) => a + b.price, 0)\n}\n'
const after = 'export function total(items) {\n  return items.reduce((a, b) => a + b.price)\n}\n'
const change = { path: 'src/total.js', diff: lineDiff(before, after), added: 1, removed: 1 }
const answer = (...dubbi: object[]) => JSON.stringify({ dubbi })
const good = {
  riga: 2,
  codice: 'return items.reduce((a, b) => a + b.price)',
  esempio: 'total([]) dà errore',
  problema: 'Senza lo 0 una lista vuota dà errore.'
}

test('a doubt goes under the row whose words it copied, whatever number it wrote', () => {
  const [doubt] = doubtsRead(answer({ ...good, riga: 40 }), change)!
  assert.equal(doubt.row, '+2\t  return items.reduce((a, b) => a + b.price)')
  assert.deepEqual(lineOfRow(doubt.row), { number: 2, code: 'return items.reduce((a, b) => a + b.price)' })
  // Copied with the signs of the diff in front.
  assert.equal(doubtsRead(answer({ ...good, codice: `+2| ${good.codice}` }), change)?.length, 1)
})

test('a line that is not in the change, one that did not change, or a doubt without an example is dropped', () => {
  assert.deepEqual(doubtsRead(answer({ ...good, codice: 'return items.length' }), change), [])
  assert.deepEqual(doubtsRead(answer({ ...good, riga: 1, codice: 'export function total(items) {' }), change), [])
  assert.deepEqual(doubtsRead(answer({ ...good, esempio: '' }), change), [])
  assert.deepEqual(doubtsRead(answer({ ...good, problema: '' }), change), [])
  assert.equal(doubtsRead('niente', change), null)
})

test('the same row gets one doubt, and the same line twice in a change takes the nearest', () => {
  assert.equal(doubtsRead(answer(good, good), change)?.length, 1)
  const twice = { path: 'a.js', diff: lineDiff('', 'go()\nconst a = 1\ngo()\n'), added: 3, removed: 0 }
  const [doubt] = doubtsRead(answer({ ...good, riga: 3, codice: 'go()' }), twice)!
  assert.equal(doubt.row, '+3\tgo()')
})

test('a doubt goes away when its row does', () => {
  const doubts = doubtsRead(answer(good), change)!
  assert.equal(doubtsStanding(doubts, [change]).length, 1)
  assert.equal(doubtsStanding(doubts, [{ ...change, diff: lineDiff(before, `${after}\n`) }]).length, 1)
  assert.equal(doubtsStanding(doubts, [{ ...change, diff: lineDiff(after, before) }]).length, 0)
  assert.equal(doubtsStanding(doubts, [{ ...change, path: 'b.js' }]).length, 0)
})

test('correcting a line above moves the other doubts with their line', () => {
  const doubts = doubtsRead(answer(good), change)!
  const longer = { ...change, diff: lineDiff(before, `// one\n// two\n${after}`) }
  const [moved] = doubtsStanding(doubts, [longer])
  assert.match(moved.row, /^\+4\t {2}return items\.reduce/)
})

test('two equal lines keep a doubt each, and correcting one does not send its doubt on the other', () => {
  const twice = { path: 'a.js', diff: lineDiff('', 'go()\nconst a = 1\ngo()\n'), added: 3, removed: 0 }
  const doubts = [1, 3].map((number) => ({ path: 'a.js', row: `+${number}\tgo()`, text: 'Manca await.' }))
  assert.equal(doubtsStanding(doubts, [twice]).length, 2)
  const one = { ...twice, diff: lineDiff('', 'await go()\nconst a = 1\ngo()\n') }
  assert.equal(doubtsStanding(doubts, [one]).length, 1)
})

test('a line only moved to the side takes the doubt on the one that is there now', () => {
  const shifted = { path: 'a.js', diff: lineDiff('if (a) go()\n', '  if (a) go()\n'), added: 1, removed: 1 }
  assert.equal(doubtsRead(answer({ ...good, riga: 1, codice: 'if (a) go()' }), shifted)?.[0].row[0], '+')
})

test('the question shows the numbers, and folded rows as a gap', () => {
  const asked = doubtsQuestion({ ...change, diff: `@12\n${change.diff}` }, '', 'italiano')
  assert.match(asked, /File: src\/total\.js/)
  assert.match(asked, /…\n {1}1\| export function total/)
  assert.match(asked, /\+2\| {3}return items/)
  assert.doesNotMatch(asked, /Il file adesso/)
})
