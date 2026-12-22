// When an answer about a photographed window offers the next step (`shared/windowGuide.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { asksWhere, guideAt, type PhotoWindow } from '../src/shared/windowGuide'

const mail: PhotoWindow = { id: 'window:1:0', name: 'Posta' }
const setup: PhotoWindow = { id: 'window:2:0', name: 'Preferenze' }
const photos: Record<string, PhotoWindow> = { a: mail, b: mail, c: setup }
const windowOf = (photo: string) => photos[photo]
const user = (id: string, content: string, images: string[] = []) => ({ id, role: 'user' as const, content, images })
const answer = (id: string) => ({ id, role: 'assistant' as const, content: 'Tocca «Lingua».' })

test('a question on where to click is a guide, one on what is written is not', () => {
  for (const text of [
    'In questa finestra, dove clicco per cambiare lingua?',
    'come faccio a stampare?',
    'Che tasto devo premere',
    'In this window, where do I click to print?',
    'How do I save it?'
  ])
    assert.equal(asksWhere(text), true, text)
  for (const text of ['Riassumi questa finestra', 'Traduci quello che vedi', 'What does it say?'])
    assert.equal(asksWhere(text), false, text)
})

test('the last answer after a photo of a window offers the next step, and counts the steps of that window', () => {
  const messages = [user('u1', 'dove clicco per la lingua?', ['a']), answer('a1')]
  assert.deepEqual(guideAt(messages, 'a1', windowOf), { window: mail, step: 1 })
  const next = [...messages, user('u2', 'Fatto, e adesso?', ['b']), answer('a2')]
  assert.deepEqual(guideAt(next, 'a2', windowOf), { window: mail, step: 2 })
  // Only under the last answer.
  assert.equal(guideAt(next, 'a1', windowOf), null)
  // Another window starts another guide.
  const other = [...next, user('u3', 'e qui dove clicco?', ['c']), answer('a3')]
  assert.deepEqual(guideAt(other, 'a3', windowOf), { window: setup, step: 1 })
})

test('a question in between keeps the guide; an ordinary photo, or another subject, does not make one', () => {
  const guide = [user('u1', 'dove clicco per la lingua?', ['a']), answer('a1')]
  assert.deepEqual(guideAt([...guide, user('u2', 'quale dei due?'), answer('a2')], 'a2', windowOf), {
    window: mail,
    step: 1
  })
  assert.equal(guideAt([user('u1', 'dove clicco?', ['x']), answer('a1')], 'a1', windowOf), null)
  assert.equal(guideAt([user('u1', 'Riassumi', ['a']), answer('a1')], 'a1', windowOf), null)
  const far = [1, 2, 3].flatMap((n) => [user(`q${n}`, 'altro'), answer(`r${n}`)])
  assert.equal(guideAt([...guide, ...far], 'r3', windowOf), null)
})
