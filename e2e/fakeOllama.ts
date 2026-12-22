// A stand-in for Ollama, with just the addresses Fioca asks for. No model is ever loaded.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

/** The model the made-up chat uses. */
export const FAKE_MODEL = 'finto:1b'
/** A second one, to try the choice of the model. */
export const OTHER_MODEL = 'altro:2b'
/** What the fake answers, when a test has not asked for something else. */
export const FAKE_REPLY = 'Questa risposta arriva dal finto Ollama.'

/** A reply that starts and never ends, to try the Stop button. */
export type Held = {
  /** True once the app has dropped the connection. */
  dropped: boolean
}

/** A translation that can be recognised: the same words, turned to capitals. One paragraph gets a wrong amount. */
const translateFake = (text: string): string => text.toUpperCase().replace('750,00', '570,00')

/**
 * Starts the fake on a free port of this computer.
 *
 * @param asleep With true no model is in memory, as after Ollama has unloaded it.
 * @returns its address, the questions received so far, how to choose or hold a reply and how to close it
 */
export async function startFakeOllama(asleep = false) {
  const questions: string[] = []
  const replies: (string | { tool: string; args: Record<string, unknown> })[] = []
  const chores: string[] = []
  const contexts: string[] = []
  const systems: string[] = []
  const asked: { model: string; think: boolean; images: number }[] = []
  /** Every paragraph asked, in order. */
  const translated: string[] = []
  let held: (Held & { start: string }) | null = null
  // Installed models with a size, so the settings can list them; /api/delete takes one away.
  const installed = [
    { name: FAKE_MODEL, size: 8_100_000_000 },
    { name: OTHER_MODEL, size: 2_900_000_000 }
  ]
  const server = createServer((req, res) => {
    if (req.url === '/api/tags' || req.url === '/api/ps') {
      const asked = req.url === '/api/ps' && asleep ? [] : installed
      return void res.end(JSON.stringify({ models: asked }))
    }
    let body = ''
    req.on('data', (chunk) => (body += chunk))
    req.on('end', () => {
      const request = body ? JSON.parse(body) : {}
      // Titles and follow-up suggestions are asked in one piece: an empty object skips them.
      // Loading takes a moment, then the model is in memory, as with the real one.
      if (req.url === '/api/generate' && request.keep_alive !== 0 && asleep) {
        return void setTimeout(() => {
          asleep = false
          res.end('{}')
        }, 1500)
      }
      // A download of a few kilobytes in three steps; then the model is installed.
      if (req.url === '/api/pull') {
        const total = 3000
        for (const completed of [1000, 2000, 3000])
          res.write(JSON.stringify({ status: 'pulling', digest: 'sha256:finto', total, completed }) + '\n')
        installed.push({ name: String(request.model ?? request.name), size: total })
        return void res.end(JSON.stringify({ status: 'success' }) + '\n')
      }
      if (req.url === '/api/delete') {
        installed.splice(0, installed.length, ...installed.filter((m) => m.name !== request.model))
        return void res.end('{}')
      }
      // A document being translated: each paragraph comes back with its numbers, after a moment.
      if (request.stream === false && request.format?.required?.[0] === '1') {
        const part = JSON.parse(request.messages.at(-1).content) as Record<string, string>
        translated.push(...Object.values(part))
        const answer = Object.fromEntries(Object.entries(part).map(([at, text]) => [at, translateFake(text)]))
        const reply = () => res.end(JSON.stringify({ message: { content: JSON.stringify(answer) } }))
        return void setTimeout(reply, 250)
      }
      if (request.stream === false) {
        const content = req.url === '/api/chat' && chores.length ? chores.shift() : '{}'
        return void res.end(JSON.stringify({ message: { content } }))
      }
      if (req.url !== '/api/chat') return void res.end('{}')
      systems.push(String(request.messages?.[0]?.content ?? ''))
      // Everything but the system prompt: the turns the model is given.
      contexts.push(JSON.stringify(request.messages?.slice(1)))
      const last = request.messages?.at(-1)
      questions.push(String(last?.content ?? ''))
      asked.push({ model: String(request.model), think: Boolean(request.think), images: last?.images?.length ?? 0 })
      if (held) {
        const reply = held
        held = null
        res.on('close', () => (reply.dropped = true))
        // No end(): the answer stays half written until the app gives up.
        return void res.write(JSON.stringify({ message: { content: reply.start }, done: false }) + '\n')
      }
      const next = replies.shift() ?? FAKE_REPLY
      const message =
        typeof next === 'string'
          ? { content: next }
          : { content: '', tool_calls: [{ function: { name: next.tool, arguments: next.args } }] }
      res.end(JSON.stringify({ message, done: true }) + '\n')
    })
  })
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    questions,
    translated,
    /** For each question, the instructions that came with it. */
    systems,
    /** For each question, the whole chat that came with it, as JSON. */
    contexts,
    /** For each question: the model asked, whether to reason and how many pictures came with it. */
    asked,
    /** Texts, or tool calls, for the next replies, in order. */
    replies,
    /** Texts for the next requests asked in one piece (a passage to redo), in order; then `{}`. */
    chores,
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
