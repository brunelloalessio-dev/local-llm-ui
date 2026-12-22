// The answer to a voice note, to paste where it came from (`shared/voiceReply.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { receivedRewrite, rewriteNote } from '../src/shared/rewrite'
import { asksVoiceReply, messageText, whatsAppLink } from '../src/shared/voiceReply'

const VOICE = ['WhatsApp Audio 2026-12-22 at 10.15.30.opus']

test('it is a reply only with a voice note, and only when it is asked for', () => {
  assert.equal(asksVoiceReply('Rispondi a questo vocale: digli di sì', VOICE), true)
  assert.equal(asksVoiceReply('scrivi una risposta per Marta', VOICE), true)
  assert.equal(asksVoiceReply('Reply that I am late', ['2 voice notes']), true)
  assert.equal(asksVoiceReply('Riassumi in poche righe, e dimmi se devo rispondere', VOICE), false)
  assert.equal(asksVoiceReply('Rispondi a questa mail.', ['posta.eml']), false)
})

test('the message is plain: no Markdown, no quotes around it', () => {
  assert.equal(messageText('«Ciao Marta, va bene **giovedì** alle 9!»'), 'Ciao Marta, va bene *giovedì* alle 9!')
  assert.equal(messageText('"Ok"'), 'Ok')
  assert.equal(messageText('Ha detto «sì» e «no»'), 'Ha detto «sì» e «no»')
})

test('the link opens WhatsApp on that device, without passing from a site', () => {
  assert.equal(
    whatsAppLink('Va bene, a giovedì & ciao'),
    'whatsapp://send?text=Va%20bene%2C%20a%20gioved%C3%AC%20%26%20ciao'
  )
})

test('it can be made more formal', () => {
  assert.equal(receivedRewrite({ kind: 'formal', previous: 'Ok' })?.kind, 'formal')
  assert.match(rewriteNote({ kind: 'formal', previous: 'Ok' }), /più formale/)
})

test('an instruction to Fioca is not a message to write', () => {
  for (const text of [
    'Rispondimi in italiano',
    'Rispondi in breve: cosa ha detto?',
    'Rispondi alla domanda: a che ora?'
  ])
    assert.equal(asksVoiceReply(text, VOICE), false, text)
  for (const text of ['Rispondi', 'Rispondi che va bene giovedì', 'Rispondigli di no', 'Rispondile che arrivo'])
    assert.equal(asksVoiceReply(text, VOICE), true, text)
})
