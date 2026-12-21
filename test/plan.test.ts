import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runPlanCall } from '../src/main/reply/planCall'
import { withoutPlanText } from '../src/shared/plan'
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
  const opened = [{ id: 't', name: 'segui_procedura' as const, label: '', detail: '' }]
  assert.deepEqual(writePlan({ plan, traces: opened }), plan.steps)
  assert.deepEqual(writePlan({ plan }, { procedure: { id: '1', nome: 'Chiusura' } }), plan.steps)
  // A procedure without numbered steps leaves the plan to the model, and so does an ordinary chat.
  assert.deepEqual(writePlan({ traces: opened }), ['Sommare', 'Scrivere'])
  assert.deepEqual(writePlan({ plan }), ['Sommare', 'Scrivere'])
})
