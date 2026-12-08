// A stand-in for Ollama, with just the addresses Fioca asks for. No model is ever loaded.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

/** The only model the fake offers. */
export const FAKE_MODEL = 'finto:1b'
/** What the fake answers, when a test has not asked for something else. */
export const FAKE_REPLY = 'Questa risposta arriva dal finto Ollama.'

/** A reply that starts and never ends, to try the Stop button. */
export type Held = {
  /** True once the app has dropped the connection. */
  dropped: boolean
}

/**
 * Starts the fake on a free port of this computer.
 *
 * @returns its address, the questions received so far, how to choose or hold a reply and how to close it
 */
export async function startFakeOllama() {
  const questions: string[] = []
  const replies: string[] = []
  const contexts: string[] = []
  let held: (Held & { start: string }) | null = null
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
      // Everything but the system prompt: the turns the model is given.
      contexts.push(JSON.stringify(request.messages?.slice(1)))
      questions.push(String(request.messages?.at(-1)?.content ?? ''))
      if (held) {
        const reply = held
        held = null
        res.on('close', () => (reply.dropped = true))
        // No end(): the answer stays half written until the app gives up.
        return void res.write(JSON.stringify({ message: { content: reply.start }, done: false }) + '\n')
      }
      res.end(JSON.stringify({ message: { content: replies.shift() ?? FAKE_REPLY }, done: true }) + '\n')
    })
  })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    questions,
    /** For each question, the whole chat that came with it, as JSON. */
    contexts,
    /** Texts for the next replies, in order. */
    replies,
    /**
     * Makes the next reply stop halfway.
     *
     * @param start The only piece of text it sends.
     * @returns the reply, which says when the app drops it
     */
    hold: (start: string): Held => {
      held = { start, dropped: false }
      return held
    },
    close: () => {
      server.closeAllConnections()
      server.close()
    }
  }
}
