// A stand-in for Ollama, with just the addresses Fioca asks for. No model is ever loaded.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

/** The only model the fake offers. */
export const FAKE_MODEL = 'finto:1b'
/** What the fake answers to every question. */
export const FAKE_REPLY = 'Questa risposta arriva dal finto Ollama.'

/**
 * Starts the fake on a free port of this computer.
 *
 * @returns its address, the questions received so far and how to close it
 */
export async function startFakeOllama() {
  const questions: string[] = []
  const server = createServer((req, res) => {
    if (req.url === '/api/tags' || req.url === '/api/ps') {
      return void res.end(JSON.stringify({ models: [{ name: FAKE_MODEL }] }))
    }
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      const request = body ? JSON.parse(body) : {}
      // Titles and follow-up suggestions are asked in one piece: an empty object skips them.
      if (request.stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
      if (req.url !== '/api/chat') return void res.end('{}')
      questions.push(String(request.messages?.at(-1)?.content ?? ''))
      res.end(JSON.stringify({ message: { content: FAKE_REPLY }, done: true }) + '\n')
    })
  })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    questions,
    close: () => {
      server.closeAllConnections()
      server.close()
    }
  }
}
