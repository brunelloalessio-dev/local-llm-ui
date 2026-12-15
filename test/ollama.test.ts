// Checks that every request to Ollama carries the same `num_ctx`, against a fake server.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { askOnce, streamChat } from '../src/main/ollama'
import { defaultSettings } from '../src/main/store'

// Bodies received by the fake Ollama.
const requests: {
  options?: { num_ctx?: number }
  stream?: boolean
  format?: unknown
  tools?: unknown[]
  think?: boolean
  messages?: { role: string; content: string }[]
}[] = []
const fake = createServer((req, res) => {
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const request = JSON.parse(body)
    requests.push(request)
    // A server that cannot follow a schema, as some engines do.
    if (request.format && request.model === 'no-format') {
      res.statusCode = 500
      res.end('{"error":"format not supported"}')
      return
    }
    // A model that writes a broken tool call: Ollama says so inside the stream, after it began.
    const broken = '{"error":"invalid arguments in call to tool \\"meteo\\""}\n'
    if (request.model === 'broken-mid' && request.tools) {
      res.end(JSON.stringify({ message: { thinking: 'penso' } }) + '\n' + broken)
      return
    }
    // Refused before the stream: a broken call while tools are offered; this model also cannot reason.
    if (request.model === 'broken-refused' && request.tools) {
      res.statusCode = request.think ? 400 : 500
      res.end(request.think ? '{"error":"model does not support thinking"}' : broken)
      return
    }
    if (request.model === 'broken-after-text') {
      res.end(JSON.stringify({ message: { content: 'Ecco' } }) + '\n' + broken)
      return
    }
    res.end(JSON.stringify({ message: { content: 'ok' }, done: true }) + '\n')
  })
})
let url = ''

before(async () => {
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  url = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`
})
after(() => void fake.close())

test('chat and short requests use the same num_ctx, so Ollama does not reload', async () => {
  const settings = { ...defaultSettings(), ollamaUrl: url, numCtx: 16384 }
  const signal = new AbortController().signal
  await streamChat(settings, 'm', 'sistema', [{ role: 'user', content: 'ciao' }], null, {
    signal,
    onContent: () => {},
    onThinking: () => {}
  })
  await askOnce(settings, 'm', 'sistema', 'ciao', signal)
  assert.deepEqual(
    requests.map((r) => r.options?.num_ctx),
    [16384, 16384]
  )
})

test('a request that reads JSON hands Ollama the schema, with the same num_ctx', async () => {
  requests.length = 0
  const settings = { ...defaultSettings(), ollamaUrl: url, numCtx: 16384 }
  const schema = { type: 'object', properties: { a: { type: 'string' } } }
  assert.equal(await askOnce(settings, 'm', 'sistema', 'ciao', new AbortController().signal, schema), 'ok')
  assert.deepEqual(requests[0].format, schema)
  assert.equal(requests[0].options?.num_ctx, 16384)
})

test('a server that refuses the schema is asked again without it', async () => {
  requests.length = 0
  const settings = { ...defaultSettings(), ollamaUrl: url }
  const answer = await askOnce(settings, 'no-format', 's', 'ciao', new AbortController().signal, { type: 'object' })
  assert.equal(answer, 'ok')
  assert.deepEqual(
    requests.map((r) => 'format' in r),
    [true, false]
  )
})

test('a tool call Ollama cannot read is recognised, an ordinary refusal is not', async () => {
  const { brokenToolCall } = await import('../src/main/ollamaStream')
  assert.equal(brokenToolCall('{"error":"invalid arguments in call to tool \\"meteo\\": invalid character"}'), true)
  assert.equal(brokenToolCall('{"error":"model requires more system memory"}'), false)
  assert.equal(brokenToolCall(''), false)
})

test('a broken tool call inside the stream is tried again, then answered without tools', async () => {
  requests.length = 0
  const settings = { ...defaultSettings(), ollamaUrl: url }
  const tool = { type: 'function' as const, function: { name: 'meteo', description: 'd', parameters: {} } }
  let thinking = ''
  const result = await streamChat(settings, 'broken-mid', 's', [{ role: 'user', content: 'ciao' }], [tool], {
    signal: new AbortController().signal,
    onContent: () => {},
    onThinking: (delta) => (thinking += delta)
  })
  assert.equal(result.content, 'ok')
  assert.deepEqual(
    requests.map((r) => Boolean(r.tools)),
    [true, true, false]
  )
  assert.equal(thinking, 'penso\n\npenso\n\n')
  // * The second try reasons; the answer without tools is told not to claim what it did not do.
  assert.deepEqual(
    requests.map((r) => r.think),
    [false, true, false]
  )
  assert.match(requests[2].messages?.at(-1)?.content ?? '', /non puoi usare strumenti/)
  assert.doesNotMatch(requests[0].messages?.at(-1)?.content ?? '', /non puoi usare strumenti/)
})

test('a model that cannot reason goes from the broken call straight to the answer without tools', async () => {
  requests.length = 0
  const settings = { ...defaultSettings(), ollamaUrl: url }
  const tool = { type: 'function' as const, function: { name: 'meteo', description: 'd', parameters: {} } }
  const handlers = { signal: new AbortController().signal, onContent: () => {}, onThinking: () => {} }
  const result = await streamChat(settings, 'broken-refused', 's', [{ role: 'user', content: 'x' }], [tool], handlers)
  assert.equal(result.content, 'ok')
  assert.deepEqual(
    requests.map((r) => [Boolean(r.tools), r.think]),
    [
      [true, false],
      [true, true],
      [false, false]
    ]
  )
})

test('a broken tool call after words of the answer is not tried again: they are on screen already', async () => {
  requests.length = 0
  const settings = { ...defaultSettings(), ollamaUrl: url }
  const tool = { type: 'function' as const, function: { name: 'meteo', description: 'd', parameters: {} } }
  const handlers = { signal: new AbortController().signal, onContent: () => {}, onThinking: () => {} }
  await assert.rejects(
    streamChat(settings, 'broken-after-text', 's', [{ role: 'user', content: 'x' }], [tool], handlers)
  )
  assert.equal(requests.length, 1)
})
