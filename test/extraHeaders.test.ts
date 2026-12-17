import assert from 'node:assert/strict'
import test from 'node:test'
import { parseExtraHeaders } from '../src/shared/extraHeaders'

test('reads one header per line and skips the bad ones', () => {
  const text =
    'X-Api-Key: abc\n\nno colon here\nHost: evil.example\nContent-Type: text/plain\nBad Name: 1\nX-Org:  team a \nX-Empty:'
  assert.deepEqual(parseExtraHeaders(text), { 'X-Api-Key': 'abc', 'X-Org': 'team a' })
})

test('sends at most ten headers and survives odd input', () => {
  const many = Array.from({ length: 15 }, (_, i) => `X-H${i}: v`).join('\r\n')
  assert.equal(Object.keys(parseExtraHeaders(many)).length, 10)
  assert.deepEqual(parseExtraHeaders(undefined as unknown as string), {})
})
