// Checks that every request to Ollama carries the same `num_ctx`, against a fake server.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { askOnce, streamChat } from '../src/main/ollama'
import { defaultSettings } from '../src/main/store'

// Bodies received by the fake Ollama.
const requests: { options?: { num_ctx?: number }; stream?: boolean }[] = []
const fake = createServer((req, res) => {
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const request = JSON.parse(body)
    requests.push(request)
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
