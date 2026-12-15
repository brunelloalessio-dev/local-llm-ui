// Plays back recorded conversations through the real reply, with no model: each file in
// test/fixtures/replays holds what the model sent, round by round, and what the chat must show after.
// A change that alters how a reply is built, how a tool is called or what the model reads breaks one of them.
// ! The recordings are made up or anonymous: never put a real chat in them.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { startChat } from '../src/main/chat'
import { createConversation, getConversation, loadStore, updateSettings } from '../src/main/store'
import type { ChatEvent, OllamaMessage } from '../src/shared/types'

/** One recorded exchange: the message, the model's rounds as Ollama streamed them, and what must come out. */
type Turn = {
  user: string
  webSearch?: boolean
  /** Each round is the list of lines Ollama sent for one request. */
  rounds: Record<string, unknown>[][]
  expect: {
    /** The text of the answer, whole. */
    reply: string
    /** The reasoning kept with the answer, when the model sent one. */
    thinking?: string
    /** The tools shown above the answer, in order. */
    tools: string[]
    /** Pieces of text the model must have been sent in the last round of this turn. */
    modelReads?: string[]
    /** An error shown under the answer instead of nothing. */
    error?: string
  }
}

/** A recording file. */
type Replay = { about: string; turns: Turn[] }

const folder = join(import.meta.dirname, 'fixtures', 'replays')
const replays = readdirSync(folder)
  .filter((name) => name.endsWith('.json'))
  .map((name) => ({ name, ...(JSON.parse(readFileSync(join(folder, name), 'utf8')) as Replay) }))

/** The rounds still to play for the turn in progress. */
let queue: Record<string, unknown>[][] = []
/** The messages of every streamed request of the turn in progress. */
let seen: OllamaMessage[][] = []

// Streamed requests get the next recorded round; the one-shot ones (title, follow-ups, memory) an empty object.
const fake = createServer((req, res) => {
  if (req.url === '/api/tags' || req.url === '/api/ps') return void res.end(JSON.stringify({ models: [] }))
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    const request = JSON.parse(body) as { stream?: boolean; messages: OllamaMessage[] }
    if (request.stream === false) return void res.end(JSON.stringify({ message: { content: '{}' } }))
    seen.push(request.messages)
    const round = queue.shift()
    if (!round) {
      res.statusCode = 500
      return void res.end(JSON.stringify({ error: 'the recording has no more rounds' }))
    }
    res.end(round.map((line) => JSON.stringify(line)).join('\n') + '\n')
  })
})

before(async () => {
  await new Promise<void>((ready) => fake.listen(0, '127.0.0.1', ready))
  loadStore()
  updateSettings({ ollamaUrl: `http://127.0.0.1:${(fake.address() as AddressInfo).port}` })
})
after(() => {
  fake.closeAllConnections()
  fake.close()
})

for (const replay of replays) {
  test(`${replay.name}: ${replay.about}`, async () => {
    const chatId = createConversation().id
    for (const [index, turn] of replay.turns.entries()) {
      queue = [...turn.rounds]
      seen = []
      const events: ChatEvent[] = []
      await startChat((event) => events.push(event), {
        conversationId: chatId,
        userId: `u${index}`,
        assistantId: `a${index}`,
        text: turn.user,
        mode: 'chat',
        model: 'm',
        webSearch: Boolean(turn.webSearch)
      })
      const where = `turn ${index + 1}`
      assert.equal(queue.length, 0, `${where}: rounds left unplayed`)
      assert.equal(seen.length, turn.rounds.length, `${where}: requests to the model`)
      const answer = getConversation(chatId)!.messages.find((message) => message.id === `a${index}`)
      assert.ok(answer, `${where}: no answer`)
      assert.equal(answer.content, turn.expect.reply, `${where}: reply`)
      assert.equal(answer.error, turn.expect.error, `${where}: error`)
      if (turn.expect.thinking !== undefined) assert.equal(answer.thinking, turn.expect.thinking, `${where}: thinking`)
      assert.deepEqual(
        (answer.traces ?? []).map((trace) => trace.name),
        turn.expect.tools,
        `${where}: tools`
      )
      const lastRequest = JSON.stringify(seen.at(-1))
      for (const piece of turn.expect.modelReads ?? [])
        assert.ok(lastRequest.includes(piece), `${where}: the model was not sent «${piece}»`)
    }
  })
}
