import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NEWS_EDITION, compareVersions, newsToShow, showsNews } from '../src/shared/whatsNew'
import { LINGUE, TESTI } from '../src/shared/lingue/index'

test('opens after an update, once, and never on a fresh install', () => {
  assert.equal(showsNews(null, true), true)
  assert.equal(showsNews('1.0.0', true), true)
  assert.equal(showsNews(NEWS_EDITION, true), false)
  assert.equal(showsNews(null, false), false)
})

test('whoever skipped updates sees the news in between, and the latest alone otherwise', () => {
  const editions = [
    { v: '1.55.0', lines: [{ icon: 'timer' as const, text: 'a' }] },
    { v: '1.54.0', lines: [{ icon: 'timer' as const, text: 'b' }] },
    { v: '1.53.0', lines: [{ icon: 'timer' as const, text: 'c' }] },
    { v: '1.52.0', lines: [{ icon: 'timer' as const, text: 'd' }] }
  ]
  assert.deepEqual(
    newsToShow(editions, '1.53.0').map((e) => e.v),
    ['1.55.0', '1.54.0']
  )
  assert.deepEqual(
    newsToShow(editions, '1.9.0').map((e) => e.v),
    ['1.55.0', '1.54.0', '1.53.0']
  )
  assert.deepEqual(
    newsToShow(editions, '1.55.0').map((e) => e.v),
    ['1.55.0']
  )
  assert.deepEqual(
    newsToShow(editions, null).map((e) => e.v),
    ['1.55.0']
  )
  assert.deepEqual(
    newsToShow(editions, 'x').map((e) => e.v),
    ['1.55.0']
  )
})

test('both languages keep the same editions, newest first, the first being the current one', () => {
  for (const code of LINGUE) {
    const list = TESTI[code].news.editions
    assert.equal(list[0].v, NEWS_EDITION)
    for (let i = 1; i < list.length; i += 1) assert.ok(compareVersions(list[i - 1].v, list[i].v) > 0)
  }
  assert.deepEqual(
    TESTI.en.news.editions.map((e) => e.v),
    TESTI.it.news.editions.map((e) => e.v)
  )
})
