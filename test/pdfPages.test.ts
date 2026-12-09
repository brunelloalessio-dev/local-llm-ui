// Page numbers on a PDF are written by the program. A later part keeps the page it continues.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { splitIntoParts } from '../src/shared/documentParts'
import { joinPdfPages } from '../src/shared/pdfPages'

test('each page keeps its own number, and an empty page is left out', () => {
  const text = joinPdfPages(
    [
      { number: 1, text: 'Prima' },
      { number: 2, text: '   ' },
      { number: 3, text: 'Terza  riga' }
    ],
    null
  )
  assert.equal(text, '[pagina 1]\nPrima\n\n[pagina 3]\nTerza riga')
  assert.match(joinPdfPages([{ number: 1, text: 'A' }], 120), /prime 120 pagine/)
})

test('a part that starts mid-page repeats that page number', () => {
  const page = `[pagina 4]\n${'a'.repeat(200)}\n\n[pagina 5]\nFine`
  const parts = splitIntoParts(page, 80)
  assert.ok(parts.length > 2)
  assert.match(parts[0], /^\[pagina 4\]/)
  assert.match(parts[1], /^\[pagina 4\]/)
  assert.ok(parts.every((part) => /\[pagina \d+\]/.test(part)))
  const next = parts.find((part) => part.includes('[pagina 5]'))
  assert.ok(next)
  assert.match(next ?? '', /\[pagina 5\]/)
})
