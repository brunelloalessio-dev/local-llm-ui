// The amber line under an answer about a document: only figures the document does not hold.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { markUncheckedFigures } from '../src/main/reply/uncheckedFigures'
import type { Live } from '../src/main/reply/live'

/** A reply to a message with this document attached, answered with this text. */
function liveWith(answer: string, document = 'Polizza\nPremio annuo: 480 euro, scade il 15/01/2027.'): Live {
  const message = { role: 'user', content: 'Quanto pago?', documenti: [{ nome: 'Polizza.pdf', testo: document }] }
  return {
    conversation: { messages: [message], transcript: [] },
    draft: { content: answer },
    system: ''
  } as unknown as Live
}

test('a figure and a date the document holds leave no amber line', () => {
  const live = liveWith('Paghi 480 euro e scade il 15/01/2027.')
  markUncheckedFigures(live)
  assert.equal(live.draft.unchecked, undefined)
})

test('an amount and a date the document does not hold are listed', () => {
  const live = liveWith('Paghi 1.250 euro entro il 03/02/2027.')
  markUncheckedFigures(live)
  assert.ok(live.draft.unchecked?.length)
  assert.ok(live.draft.unchecked?.some((item) => item.includes('1.250')))
})

test('with nothing attached and nothing searched there is no line', () => {
  const live = liveWith('Paghi 1.250 euro.')
  ;(live.conversation.messages[0] as { documenti?: unknown }).documenti = undefined
  markUncheckedFigures(live)
  assert.equal(live.draft.unchecked, undefined)
})
