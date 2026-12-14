// Checks that every request to Ollama carries the same `num_ctx`, against a fake server.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { askOnce, streamChat } from '../src/main/ollama'
import { defaultSettings } from '../src/main/store'

// Bodies received by the fake Ollama.
const requests: { options?: { num_ctx?: number }; stream?: boolean; format?: unknown }[] = []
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
