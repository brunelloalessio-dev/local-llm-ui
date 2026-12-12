import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countSearchCalls, needsMoreSearch, unreadPages } from '../src/shared/deepSearch'

test('a model that never searched is left alone', () => {
  assert.equal(needsMoreSearch({ searches: 0, pages: 0, nudges: 0 }, 1, 8), false)
})

test('one search and no pages is sent back', () => {
  assert.equal(needsMoreSearch({ searches: 1, pages: 0, nudges: 0 }, 2, 8), true)
})

test('enough searches and pages may answer', () => {
  assert.equal(needsMoreSearch({ searches: 2, pages: 4, nudges: 0 }, 5, 8), false)
})

test('it asks at most twice and never on the last rounds', () => {
  assert.equal(needsMoreSearch({ searches: 1, pages: 0, nudges: 2 }, 3, 8), false)
  assert.equal(needsMoreSearch({ searches: 1, pages: 0, nudges: 0 }, 6, 8), true)
  assert.equal(needsMoreSearch({ searches: 1, pages: 0, nudges: 0 }, 7, 8), false)
})

test('counts only the search tools', () => {
  const effort = { searches: 0, pages: 0, nudges: 0 }
  countSearchCalls(effort, ['web_search', 'fetch_page', 'fetch_page', 'calcola'])
  assert.deepEqual(effort, { searches: 1, pages: 2, nudges: 0 })
})

test('names unread pages, one per site first', () => {
  const traces = [
    { name: 'web_search', sources: [{ url: 'https://a.it/1' }, { url: 'https://a.it/2' }, { url: 'https://b.it/1' }] },
    { name: 'fetch_page', sources: [{ url: 'https://b.it/1' }] },
    { name: 'web_search', sources: [{ url: 'https://www.c.it/x' }, { url: 'https://a.it/1' }] }
  ]
  assert.deepEqual(unreadPages(traces, 3), ['https://a.it/1', 'https://www.c.it/x', 'https://a.it/2'])
  assert.deepEqual(unreadPages(traces, 1), ['https://a.it/1'])
})

test('a failed search gives no pages to read', () => {
  assert.deepEqual(unreadPages([{ name: 'web_search', failed: true, sources: [{ url: 'https://a.it' }] }], 3), [])
})
