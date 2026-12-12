import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shortenOldReadings } from '../src/shared/oldReadings'
import type { OllamaMessage } from '../src/shared/types'

const page = (url: string): OllamaMessage => ({
  role: 'tool',
  tool_name: 'fetch_page',
  content: JSON.stringify({ url, title: 'Titolo', content: 'testo lungo '.repeat(500) })
})
const search: OllamaMessage = {
  role: 'tool',
  tool_name: 'web_search',
  content: JSON.stringify({ query: 'meteo', results: [{ title: 'A', url: 'https://a.it', snippet: 'tanto testo' }] })
}

/** A chat with a search answered, a second question answered, and a third just sent. */
function chat(): OllamaMessage[] {
  return [
    { role: 'user', content: 'prima' },
    { role: 'assistant', content: '', tool_calls: [] },
    search,
    page('https://a.it'),
    { role: 'user', hidden: true, content: 'cerca ancora' },
    { role: 'assistant', content: 'risposta uno' },
    { role: 'user', content: 'seconda' },
    { role: 'assistant', content: '', tool_calls: [] },
    page('https://b.it'),
    { role: 'assistant', content: 'risposta due' }
  ]
}

test('pages before the last user message keep only title and address', () => {
  const transcript = structuredClone(chat())
  assert.equal(shortenOldReadings(transcript), 2)
  const old = JSON.parse(transcript[3].content)
  assert.equal(old.url, 'https://a.it')
  assert.equal(old.content, undefined)
  assert.deepEqual(JSON.parse(transcript[2].content), {
    query: 'meteo',
    results: [{ title: 'A', url: 'https://a.it' }]
  })
})

test('the latest answer keeps its pages whole', () => {
  const transcript = structuredClone(chat())
  shortenOldReadings(transcript)
  assert.match(transcript[8].content, /testo lungo/)
})

test('a second pass changes nothing', () => {
  const transcript = structuredClone(chat())
  shortenOldReadings(transcript)
  const once = JSON.stringify(transcript)
  assert.equal(shortenOldReadings(transcript), 0)
  assert.equal(JSON.stringify(transcript), once)
})

test('other tools and broken results are left alone', () => {
  const transcript: OllamaMessage[] = [
    { role: 'tool', tool_name: 'calcola', content: '{"risultato":4}' },
    { role: 'tool', tool_name: 'fetch_page', content: 'non json' },
    { role: 'tool', tool_name: 'fetch_page', content: '{"error":"irraggiungibile"}' },
    { role: 'user', content: 'dopo' }
  ]
  const before = JSON.stringify(transcript)
  assert.equal(shortenOldReadings(transcript), 0)
  assert.equal(JSON.stringify(transcript), before)
})
