// The difference between two spreadsheets is computed, cell by cell, without the model.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { diffSheets, diffTable } from '../src/shared/sheetDiff'

const file = (name: string, text: string) => ({ name, text, cut: false })

test('rows named by the first column are matched by name, with new and gone rows', () => {
  const before = file('a.xlsx', 'Foglio «Spese»\nVoce\tImporto\nLuce\t80\nGas\t50\nAcqua\t20')
  const after = file('b.xlsx', 'Foglio «Spese»\nVoce\tImporto\nGas\t55\nLuce\t80\nInternet\t30')
  const { changes, more } = diffSheets(before, after)
  assert.equal(more, 0)
  assert.deepEqual(
    changes.map((c) => [c.row, c.column, c.before, c.after]),
    [
      ['Gas', 'Importo', '50', '55'],
      ['Internet', '—', '—', 'Internet · 30'],
      ['Acqua', '—', 'Acqua · 20', '—']
    ]
  )
})

test('rows without names are matched by place, and equal files have no differences', () => {
  const before = file('a.csv', 'x;y\n1;2\n1;3')
  const after = file('b.csv', 'x;y\n1;2\n1;4')
  assert.deepEqual(
    diffSheets(before, after).changes.map((c) => [c.row, c.column, c.before, c.after]),
    [['3', 'y', '3', '4']]
  )
  assert.equal(diffTable(diffSheets(before, before)), 'Nessuna differenza tra i due fogli.')
})

test('the table cuts long lists and escapes bars', () => {
  const rows = (n: number) => Array.from({ length: 70 }, (_, i) => `k${i}\t${n}`).join('\n')
  const diff = diffSheets(
    file('a.xlsx', `Foglio «S»\nK\tV\n${rows(1)}`),
    file('b.xlsx', `Foglio «S»\nK\tV\n${rows(2)}`)
  )
  assert.equal(diff.changes.length, 60)
  assert.equal(diff.more, 10)
  assert.match(diffTable(diff), /…e altre 10 differenze/)
  assert.match(
    diffTable({ changes: [{ sheet: 'S', row: 'r', column: 'c', before: 'a|b', after: 'c' }], more: 0 }),
    /a\\\|b/
  )
})

test('a renamed column is a difference of row 1', () => {
  const before = file('a.csv', 'x;y\n1;2')
  const after = file('b.csv', 'x;z\n1;2')
  assert.deepEqual(
    diffSheets(before, after).changes.map((c) => [c.row, c.column, c.before, c.after]),
    [['1', 'B', 'y', 'z']]
  )
})
