// The page printed when a chat is saved as PDF (`shared/chatPdf.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerImageHtml, chatPdfHtml, chatPdfSource, imageScale } from '../src/shared/chatPdf'

const chat = `# Il faro

**Tu**

Come funziona?

**Fioca**

Una lente.
`

test('a chat becomes a page: title, speakers, and no script from the text', () => {
  const html = chatPdfHtml(`${chat}\n<script>alert(1)</script>`)
  assert.ok(html.includes('<h1>Il faro</h1>'))
  assert.ok(html.includes('<strong>Tu</strong>'))
  assert.ok(html.includes('<strong>Fioca</strong>'))
  assert.ok(html.includes('<p>Una lente.</p>'))
  assert.equal(html.includes('<script'), false)
  assert.ok(html.includes('&lt;script&gt;'))
})

test('code stays text, a web link stays a link, and a script link does not', () => {
  const html = chatPdfHtml('```\n<script>\n```\n\n[vai](javascript:alert(1)) [ok](https://example.com/a)')
  assert.ok(html.includes('<pre><code>&lt;script&gt;</code></pre>'))
  assert.equal(html.includes('href="javascript:'), false)
  assert.ok(html.includes('href="https://example.com/a"'))
})

test('a picture is its name, and a table keeps an escaped cell', () => {
  const html = chatPdfHtml('![foto](https://example.com/a.png)\n\n| Mese | Spesa |\n| --- | --- |\n| Marzo | <12 |')
  assert.equal(html.includes('<img'), false)
  assert.equal(html.includes('https://example.com/a.png'), false)
  assert.ok(html.includes('foto'))
  assert.ok(html.includes('<td>&lt;12</td>'))
})

test('lists, a quote and a rule are blocks', () => {
  const html = chatPdfHtml('- uno\n- due\n\n1. primo\n\n> detto\n\n---')
  assert.ok(html.includes('<ul><li>uno</li><li>due</li></ul>'))
  assert.ok(html.includes('<ol><li>primo</li></ol>'))
  assert.ok(html.includes('<blockquote><p>detto</p></blockquote>'))
  assert.ok(html.includes('<hr>'))
})

test('a short chat is kept, and a long one stops on a line with the note outside the code', () => {
  assert.equal(chatPdfSource('# Ciao', 100, 'Fine.'), '# Ciao')
  assert.equal(chatPdfSource(12, 10, 'Fine.'), '')
  const cut = chatPdfSource(`\`\`\`\nalert(1)\n${'b'.repeat(80)}`, 20, 'Fine.')
  assert.ok(cut.endsWith('Fine.'))
  assert.ok(cut.includes('```\n'))
  const html = chatPdfHtml(cut)
  assert.ok(html.indexOf('</code></pre>') < html.indexOf('Fine.'))
})

test('the picture of an answer is escaped like the PDF, and a very long one is drawn smaller', () => {
  const html = answerImageHtml('# Pesto\n\n<img src=x onerror=alert(1)>')
  assert.ok(html.includes('<h1>Pesto</h1>'))
  assert.ok(!html.includes('<img'))
  assert.equal(imageScale(1000), 2)
  assert.ok(imageScale(20_000) * 20_000 <= 16_000)
})
