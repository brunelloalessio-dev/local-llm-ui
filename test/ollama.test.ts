// Checks that every request to Ollama carries the same `num_ctx`, against a fake server.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import { askOnce, streamChat } from '../src/main/ollama'
import { defaultSettings } from '../src/main/store'

// Bodies received by the fake Ollama.
const richieste: { options?: { num_ctx?: number }; stream?: boolean }[] = []
const finto = createServer((req, res) => {
  let corpo = ''
  req.on('data', (pezzo) => (corpo += pezzo))
  req.on('end', () => {
    const richiesta = JSON.parse(corpo)
    richieste.push(richiesta)
    res.end(JSON.stringify({ message: { content: 'ok' }, done: true }) + '\n')
  })
})
let url = ''

before(async () => {
  await new Promise<void>((pronto) => finto.listen(0, '127.0.0.1', pronto))
  url = `http://127.0.0.1:${(finto.address() as AddressInfo).port}`
})
after(() => void finto.close())

test('la chat e le richieste brevi usano lo stesso num_ctx, così Ollama non ricarica', async () => {
  const settings = { ...defaultSettings(), ollamaUrl: url, numCtx: 16384 }
  const signal = new AbortController().signal
  await streamChat(settings, 'm', 'sistema', [{ role: 'user', content: 'ciao' }], null, {
    signal,
    onContent: () => {},
    onThinking: () => {}
  })
  await askOnce(settings, 'm', 'sistema', 'ciao', signal)
  assert.deepEqual(richieste.map((r) => r.options?.num_ctx), [16384, 16384])
})
