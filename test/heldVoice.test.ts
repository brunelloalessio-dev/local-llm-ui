import assert from 'node:assert/strict'
import { test } from 'node:test'
import { heardIn, isJoinable, type HeldNote } from '../src/shared/heldVoice'
import { TESTI } from '../src/shared/lingue/index'
import { voiceNotesText } from '../src/shared/voiceNotes'
import { encodeWav } from '../src/shared/wav'

const words = TESTI.it.allegati.voiceNotes

/** A held note that sounds for some seconds. */
const note = (text: string, seconds = 2): HeldNote => ({
  text,
  times: [[0, 0]],
  sound: encodeWav([new Int16Array(16_000 * seconds)], 16_000)
})

/** The attachment made of some notes, a minute apart. */
const attachment = (...texts: (string | null)[]) =>
  voiceNotesText(
    texts.map((text, index) => ({ name: `PTT-2026-12-22 at 10.0${index}.00.opus`, lastModified: 0, text })),
    words
  )

test('finds the notes of an attachment in the order of its text and places their sentences', () => {
  const text = attachment('Ciao, ci vediamo.', 'Va bene.')
  const found = heardIn(text, [note('Va bene.'), note('Ciao, ci vediamo.', 3)])
  assert.ok(found)
  assert.deepEqual(
    found.notes.map(({ text }) => text),
    ['Ciao, ci vediamo.', 'Va bene.']
  )
  assert.deepEqual(found.times, [
    [text.indexOf('Ciao'), 0],
    [text.indexOf('Va bene.'), 3]
  ])
})

test('keeps no sound when a note of the attachment is not waiting', () => {
  assert.equal(heardIn(attachment('Ciao.', 'Va bene.'), [note('Va bene.')]), null)
  // A short note is not found inside the words of another one.
  assert.equal(heardIn(attachment('Va bene.\nA domani.'), [note('Va bene.')]), null)
  assert.equal(heardIn('Un testo qualsiasi', [note('qualsiasi')]), null)
})

test('a note that could not be read does not stop the others, and two equal notes are both found', () => {
  assert.equal(heardIn(attachment('Sì.', null), [note('Sì.')])?.notes.length, 1)
  assert.equal(heardIn(attachment('Sì.', 'Sì.'), [note('Sì.'), note('Sì.')])?.notes.length, 2)
})

test('joins only a WAV as the page writes it', () => {
  assert.equal(isJoinable(encodeWav([new Int16Array(10)], 16_000)), true)
  assert.equal(isJoinable(encodeWav([new Int16Array(10)], 44_100)), false)
  assert.equal(isJoinable(new TextEncoder().encode('OggS'.repeat(20))), false)
})
