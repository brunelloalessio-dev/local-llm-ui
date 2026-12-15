// Checks how «[pagina N]» becomes a link (`shared/pageCitations.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { linkPageCitations, pageOfHref } from '../src/shared/pageCitations'

test('a citation becomes a link to its page', () => {
  assert.equal(linkPageCitations('Costa 4 euro [pagina 3].'), 'Costa 4 euro [pagina 3](#pagina-3).')
  assert.equal(pageOfHref('#pagina-3'), 3)
})

test('code is left as it is, and an existing link is not doubled', () => {
  assert.equal(linkPageCitations('`[pagina 3]`'), '`[pagina 3]`')
  assert.equal(linkPageCitations('```\n[pagina 3]\n```'), '```\n[pagina 3]\n```')
  assert.equal(linkPageCitations('[pagina 3](https://example.com)'), '[pagina 3](https://example.com)')
})

test('only real citations are pages', () => {
  assert.equal(pageOfHref('#pagina-0'), null)
  assert.equal(pageOfHref('https://example.com'), null)
  assert.equal(pageOfHref(undefined), null)
})
