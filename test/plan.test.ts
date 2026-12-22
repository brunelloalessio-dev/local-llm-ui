import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TESTI } from '../src/shared/lingue/index'
import { preparePlan, runPlanCall } from '../src/main/reply/planCall'
import { cleanPlan, withoutPlanText } from '../src/shared/plan'
import type { Conversation, UiMessage } from '../src/shared/types'

test('withoutPlanText drops a plan tool written as text', () => {
  assert.equal(withoutPlanText('Fatto.\n\npasso_fatto(numero=2)'), 'Fatto.')
  assert.equal(withoutPlanText('Ecco `passo_fatto` come funziona'), 'Ecco `passo_fatto` come funziona')
})

/** Writes a plan of two steps over a draft, and gives back the steps shown. */
function writePlan(draft: Partial<UiMessage>, question: Partial<UiMessage> = {}): string[] | undefined {
  const reply = { id: 'a', role: 'assistant', content: '', ...draft } as UiMessage
  const asked = { id: 'q', role: 'user', content: 'Chiudi il mese', ...question } as UiMessage
  const conversation = { id: 'c', messages: [asked, reply], transcript: [] } as unknown as Conversation
  const call = { function: { name: 'scrivi_piano', arguments: { passi: ['Sommare', 'Scrivere'] } } }
  runPlanCall(call, { emit: () => {}, conversation, draft: reply })
  return reply.plan?.steps
}

test('the model cannot write its own plan over the steps of a procedure', () => {
  const plan = { steps: ['Leggi', 'Somma', 'Scrivi'], done: 1 }
  assert.deepEqual(writePlan({ plan: { ...plan, fromProcedure: true } }), plan.steps)
  // Its own plan it can correct, also in a procedure without numbered steps, and so in an ordinary chat.
  assert.deepEqual(writePlan({ plan }), ['Sommare', 'Scrivere'])
  assert.deepEqual(writePlan({ plan }, { procedure: { id: '1', nome: 'Chiusura' } }), ['Sommare', 'Scrivere'])
  assert.deepEqual(writePlan({}), ['Sommare', 'Scrivere'])
})

test('a plan taken up after a pause still belongs to its procedure', () => {
  const steps = ['Leggi', 'Somma', 'Scrivi']
  assert.deepEqual(cleanPlan({ steps, done: 1, fromProcedure: true }), { steps, done: 1, fromProcedure: true })
  assert.deepEqual(cleanPlan({ steps, done: 1, fromProcedure: 'sì' }), { steps, done: 1 })
  const paused = {
    id: 'a',
    role: 'assistant',
    content: '',
    paused: true,
    plan: { steps, done: 1, fromProcedure: true }
  }
  const draft = { id: 'b', role: 'assistant', content: '' } as UiMessage
  const conversation = {
    id: 'c',
    messages: [paused, { id: 'q', role: 'user', content: TESTI.it.chat.carryOn }, draft],
    transcript: []
  } as unknown as Conversation
  preparePlan({
    emit: () => {},
    request: { text: TESTI.it.chat.carryOn } as never,
    conversation,
    draft,
    settings: null,
    userTurn: { role: 'user', content: TESTI.it.chat.carryOn },
    canPropose: true,
    planOnly: false
  })
  assert.deepEqual(draft.plan, { steps, done: 1, fromProcedure: true })
})
