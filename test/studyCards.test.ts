// Checks the study cards the model draws from a document (`shared/studyCards.ts`, `main/reply/studyCall.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { STUDY_CARDS_MAX } from '../src/shared/limits'
import { studyFromArgs } from '../src/shared/studyCards'
import { hasDocumentToStudy, runStudyCall } from '../src/main/reply/studyCall'
import type { Conversation, UiMessage } from '../src/shared/types'

test('cards need a question and an answer, at least two, and are cut at the most', () => {
  const two = studyFromArgs({
    schede: [
      { domanda: 'Che cos’è il PIL?', risposta: 'Il valore di ciò che un paese produce in un anno.' },
      { domanda: 'Chi fissa i tassi?', risposta: 'La banca centrale.' },
      { domanda: '', risposta: 'senza domanda' },
      'non una scheda'
    ]
  })
  assert.ok('cards' in two)
  assert.equal(two.cards.length, 2)
  assert.equal(two.cards[1].question, 'Chi fissa i tassi?')
  assert.ok('errore' in studyFromArgs({ schede: [{ domanda: 'a', risposta: 'b' }] }))
  assert.ok('errore' in studyFromArgs({}))
  const many = studyFromArgs({ schede: Array.from({ length: 50 }, (_, i) => ({ domanda: `D${i}`, risposta: 'R' })) })
  assert.ok('cards' in many)
  assert.equal(many.cards.length, STUDY_CARDS_MAX)
})

test('the tool is offered only with a document on the last message, and puts one deck on the answer', () => {
  const asked: UiMessage = {
    id: 'u',
    role: 'user',
    content: 'Fammi delle schede',
    documento: { nome: 'appunti.pdf', testo: 'Il PIL…' }
  }
  const chat = { messages: [asked], transcript: [] } as unknown as Conversation
  assert.equal(hasDocumentToStudy(chat), true)
  assert.equal(hasDocumentToStudy({ ...chat, messages: [{ ...asked, documento: undefined }] }), false)
  const draft: UiMessage = { id: 'a', role: 'assistant', content: '' }
  const call = {
    function: {
      name: 'schede_di_studio',
      arguments: {
        schede: [
          { domanda: 'A?', risposta: 'a' },
          { domanda: 'B?', risposta: 'b' }
        ]
      }
    }
  }
  runStudyCall(call, { conversation: chat, draft })
  assert.equal(draft.studyCards?.length, 2)
  runStudyCall(call, { conversation: chat, draft })
  assert.match(String(chat.transcript.at(-1)?.content), /già/)
})
