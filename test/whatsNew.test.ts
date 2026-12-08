import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NEWS_EDITION, showsNews } from '../src/shared/whatsNew'

test('opens after an update, once, and never on a fresh install', () => {
  assert.equal(showsNews(null, true), true)
  assert.equal(showsNews('1.0.0', true), true)
  assert.equal(showsNews(NEWS_EDITION, true), false)
  assert.equal(showsNews(null, false), false)
})
