// Where the paper of a document is: kept with it, found by the quick jump, and told only to the window.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findInDocuments } from '../src/shared/documentFind'
import { documentInfos, readProjectDocuments } from '../src/shared/projectDocuments'

const [policy] = readProjectDocuments({
  documents: [{ id: 'a', name: 'Polizza.pdf', text: 'Premio 480 euro.', addedAt: 1, place: '  faldone\nblu, 12 ' }]
})

test('the place is kept on one line and another device does not get it', () => {
  assert.equal(policy.place, 'faldone blu, 12')
  assert.equal(documentInfos([policy])[0].place, 'faldone blu, 12')
  assert.equal('place' in documentInfos([policy], false)[0], false)
})

test('a document is found by where its paper is', () => {
  const [match] = findInDocuments([{ id: 'casa', documents: [policy] }], 'faldone blu')
  assert.deepEqual([match.name, match.snippet], ['Polizza.pdf', 'faldone blu, 12'])
})
