import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerRepeatedCall, callKey, forgetIfFailed, REPEATED_CALL } from '../src/main/reply/repeatedCall'
import type { Live } from '../src/main/reply/live'

/** A reply with only what the check reads. */
const live = (coding = false) =>
  ({ coding, calls: new Set<string>(), conversation: { transcript: [] } }) as unknown as Live

/** A call of the date tool. */
const call = (args: Record<string, unknown>) => ({ function: { name: 'calcola_data', arguments: args } })

test('the same arguments in another order make the same call', () => {
  assert.equal(callKey(call({ a: 1, b: { y: 2, x: 1 } })), callKey(call({ b: { x: 1, y: 2 }, a: 1 })))
  assert.notEqual(callKey(call({ a: 1 })), callKey(call({ a: 2 })))
})

test('a second identical call is answered with the reminder, a different one runs', () => {
  const reply = live()
  assert.equal(answerRepeatedCall(reply, call({ operazione: 'fuso' })), false)
  assert.equal(answerRepeatedCall(reply, call({ operazione: 'fuso' })), true)
  assert.equal(answerRepeatedCall(reply, call({ operazione: 'fuso', a_fuso: 'America/New_York' })), false)
  assert.deepEqual(reply.conversation.transcript, [{ role: 'tool', tool_name: 'calcola_data', content: REPEATED_CALL }])
})

test('in a coding chat the same call runs again', () => {
  const reply = live(true)
  answerRepeatedCall(reply, call({ comando: 'npm test' }))
  assert.equal(answerRepeatedCall(reply, call({ comando: 'npm test' })), false)
})

test('a call that failed can be made again', () => {
  const reply = live()
  const search = { function: { name: 'web_search', arguments: { query: 'faro' } } }
  answerRepeatedCall(reply, search)
  reply.conversation.transcript.push({ role: 'tool', tool_name: 'web_search', content: '{"error":"rete assente"}' })
  forgetIfFailed(reply, search)
  assert.equal(answerRepeatedCall(reply, search), false)
})
