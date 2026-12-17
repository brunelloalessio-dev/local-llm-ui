// Checks which message-box texts count as «only a link».
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pastedLink } from '../src/shared/pastedLink'

test('only one web address alone counts', () => {
  assert.equal(pastedLink(' https://esempio.it/articolo?id=1 '), 'https://esempio.it/articolo?id=1')
  assert.equal(pastedLink('http://esempio.it'), 'http://esempio.it')
  assert.equal(pastedLink('guarda https://esempio.it'), null)
  assert.equal(pastedLink('https://a.it https://b.it'), null)
  assert.equal(pastedLink('ftp://esempio.it/file'), null)
  assert.equal(pastedLink('javascript:alert(1)'), null)
  assert.equal(pastedLink('http://localhost'), null)
  assert.equal(pastedLink(''), null)
})
