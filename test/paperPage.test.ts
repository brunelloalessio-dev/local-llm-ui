// The page for paper: every text is safe, and nothing of the screen or of the data blocks goes on it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withoutDrawn } from '../src/shared/drawnBlocks'
import { paperHtml } from '../src/shared/paperPage'

test('title, note and day on top, then each piece in its own way', () => {
  const html = paperHtml(
    {
      title: 'Risotto <al> forno',
      note: 'Per 4 persone',
      parts: [
        { kind: 'heading', text: 'Ingredienti' },
        { kind: 'checks', items: ['riso, 320 g', '<img src=x onerror=alert(1)>'] },
        { kind: 'steps', items: ['Tosta il riso'] }
      ]
    },
    '22 dicembre 2026'
  )
  assert.match(html, /^<h1>Risotto &lt;al&gt; forno<\/h1><p class="when">Per 4 persone · 22 dicembre 2026<\/p>/)
  assert.match(html, /<ul class="checks"><li>riso, 320 g<\/li><li>&lt;img/)
  assert.match(html, /<ol><li>Tosta il riso<\/li><\/ol>/)
  assert.doesNotMatch(html, /<img/)
})

test('a sheet goes without its empty rows and columns', () => {
  const rows = [
    ['Voce', 'Euro', ''],
    ['Pane', '', ''],
    ['', '', ''],
    ['Totale', '3,20', '']
  ]
  assert.equal(
    paperHtml({ title: 'Spesa', parts: [{ kind: 'table', rows }] }, 'oggi').split('</p>')[1],
    '<table><thead><tr><th>Voce</th><th>Euro</th></tr></thead><tbody><tr><td>Pane</td><td></td></tr><tr><td>Totale</td><td>3,20</td></tr></tbody></table>'
  )
  assert.doesNotMatch(paperHtml({ title: 'x', parts: [{ kind: 'table', rows: [['']] }] }, 'oggi'), /table/)
})

test('an answer goes on paper with its words and its tables, not with the data of its cards', () => {
  const answer = 'Ecco.\n\n```ricetta\n{"titolo":"x"}\n```\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n```js\nlet a\n```'
  assert.equal(withoutDrawn(answer), 'Ecco.\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n```js\nlet a\n```')
  const html = paperHtml({ title: 'x', parts: [{ kind: 'markdown', text: withoutDrawn(answer) }] }, 'oggi')
  assert.match(html, /<table>/)
  assert.doesNotMatch(html, /titolo/)
})
