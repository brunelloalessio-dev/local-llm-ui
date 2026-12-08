// Checks what is put on the clipboard when a table is copied (`shared/tableCopy.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tableClipboard } from '../src/shared/tableCopy'

test('a table becomes cells, as HTML and as text with tabs', () => {
  const { html, text } = tableClipboard([
    ['Mese', 'Spesa'],
    [' Marzo\n', '<12 & più>']
  ])
  assert.equal(text, 'Mese\tSpesa\nMarzo\t<12 & più>')
  assert.ok(html.includes('<tr><td>Marzo</td><td>&lt;12 &amp; più&gt;</td></tr>'))
})

test('nothing pasted runs as a formula, and signed numbers stay numbers', () => {
  const cells = ['=1+1', '@SOMMA(A1)', '+CMD()', '-2+3*A1', '-12,50 €', '+3%', '-', 'a=b', '"=1+1"']
  assert.equal(tableClipboard([cells]).text, "'=1+1\t'@SOMMA(A1)\t'+CMD()\t'-2+3*A1\t-12,50 €\t+3%\t-\ta=b\t'\"=1+1\"")
})
