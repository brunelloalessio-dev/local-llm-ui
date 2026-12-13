// Checks the line diff of the Coding card: numbers, context, folding and the cut.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { diffAsText, lineDiff } from '../src/shared/lineDiff'

test('a changed line shows its number, the removed line first, with context around', () => {
  assert.equal(lineDiff('a\nb\n', 'a\nc\n'), ' 1\ta\n-2\tb\n+2\tc')
})

test('only the change and three lines around it are shown, the rest is folded', () => {
  const before = Array.from({ length: 20 }, (_, index) => `riga ${index + 1}`).join('\n')
  const after = before.replace('riga 10', 'riga dieci')
  const rows = lineDiff(before, after).split('\n')
  assert.deepEqual(rows, [
    '@6',
    ' 7\triga 7',
    ' 8\triga 8',
    ' 9\triga 9',
    '-10\triga 10',
    '+10\triga dieci',
    ' 11\triga 11',
    ' 12\triga 12',
    ' 13\triga 13',
    '@7'
  ])
  assert.equal(diffAsText('@6\n-10\tx'), '… 6\n- 10 x')
})

test('an added function keeps the old lines as context, a new file is all added, a long one is cut', () => {
  const before = 'export function somma(a, b) {\n  return a + b\n}\n'
  const after = `${before}\nfunction sottrai(a, b) {\n  return a - b\n}\n`
  assert.equal(
    lineDiff(before, after)
      .split('\n')
      .filter((row) => row.startsWith('-')).length,
    0
  )
  assert.equal(lineDiff('', 'x\ny'), '+1\tx\n+2\ty')
  const long = Array.from({ length: 50 }, (_, index) => `${index}`).join('\n')
  assert.equal(lineDiff('', long, 10).split('\n').at(-1), '~40')
})
