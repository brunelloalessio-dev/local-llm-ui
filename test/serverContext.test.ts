// The error of a server whose model has a small context (`main/openaiCompat.ts`): at home the person can raise it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { streamOpenAi } from '../src/main/openaiCompat'
import { getSettings } from '../src/main/store'
import { errorKind } from '../src/shared/errorAdvice'

/** What is said when the server at an address refuses for the context. */
async function refusal(openaiBaseUrl: string): Promise<string> {
  const real = globalThis.fetch
  globalThis.fetch = async () => new Response('{"error":"Context size has been exceeded."}', { status: 500 })
  const settings = { ...getSettings(), provider: 'openai' as const, openaiBaseUrl }
  const handlers = { onContent: () => {}, onThinking: () => {}, signal: new AbortController().signal } as never
  try {
    await streamOpenAi(settings, 'qwen3-4b', '', [{ role: 'user', content: 'Ciao' }], null, handlers)
    return ''
  } catch (error) {
    return (error as Error).message
  } finally {
    globalThis.fetch = real
  }
}

test('a small context is put down to the program only when the server is at home', async () => {
  assert.equal(errorKind(await refusal('http://127.0.0.1:1337/v1')), 'serverContext')
  assert.equal(errorKind(await refusal('http://192.168.1.20:1234/v1')), 'serverContext')
  // Online nobody can raise it: the chat is too long, and a new one helps.
  assert.equal(errorKind(await refusal('https://api.openai.com/v1')), 'context')
})
