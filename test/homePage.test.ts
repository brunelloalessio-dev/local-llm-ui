// The printed page of the house: every line is a thing, none ends up as the heading of its table.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { paperHtml, titledTable } from '../src/shared/paperPage'

test('a table under its title has no heading row', () => {
  const html = paperHtml({ title: 'Casa', parts: titledTable('Chi chiamare', [['Agenzia Lodi', '02 555']]) }, 'oggi')
  assert.match(html, /<tbody><tr><td>Agenzia Lodi<\/td>/)
  assert.doesNotMatch(html, /<thead>/)
  assert.deepEqual(titledTable('Vuota', []), [])
})
