// Checks the order, the date and the text of voice notes attached to a message.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { it as italian } from '../src/shared/lingue/it'
import {
  groupRecordings,
  isVoiceNoteName,
  orderVoiceNotes,
  voiceNoteMoment,
  voiceNotesText
} from '../src/shared/voiceNotes'
import { documentActionOf } from '../src/shared/documentAction'

const saved = new Date(2026, 11, 24, 8, 5).getTime()
const words = italian.allegati.voiceNotes
/** A note as the page passes it on. */
const note = (name: string, text: string | null = 'ciao', lastModified = saved) => ({ name, text, lastModified })

test('the day and the hour come from the name WhatsApp gives', () => {
  const at = (...parts: [number, number, number, number?, number?, number?]) => new Date(...parts).getTime()
  assert.deepEqual(voiceNoteMoment('WhatsApp Audio 2026-12-22 at 10.15.30.opus', saved), {
    at: at(2026, 11, 22, 10, 15, 30),
    time: true
  })
  assert.deepEqual(voiceNoteMoment('00000012-AUDIO-2026-12-22-18-05-09.opus', saved), {
    at: at(2026, 11, 22, 18, 5, 9),
    time: true
  })
  assert.deepEqual(voiceNoteMoment('WhatsApp Ptt 2026-12-22 at 3.07.00 PM.ogg', saved), {
    at: at(2026, 11, 22, 15, 7, 0),
    time: true
  })
})

test('Android names carry the day only, and the hour is not made up from the file', () => {
  assert.deepEqual(voiceNoteMoment('PTT-20261222-WA0003.opus', new Date(2026, 11, 22, 9).getTime()), {
    at: new Date(2026, 11, 22).getTime(),
    time: false
  })
})

test('without a date in the name, or with an impossible one, the file says when it was saved', () => {
  assert.deepEqual(voiceNoteMoment('audio.ogg', saved), { at: saved, time: true })
  assert.deepEqual(voiceNoteMoment('PTT-20261399-WA0003.opus', saved), { at: saved, time: true })
})

test('notes go from the oldest, and on a day without hours by the number in the name', () => {
  const names = (list: { name: string }[]) => list.map(({ name }) => name)
  assert.deepEqual(
    names(
      orderVoiceNotes([
        note('PTT-20261222-WA0010.opus'),
        note('WhatsApp Audio 2026-12-21 at 22.00.00.opus'),
        note('PTT-20261222-WA0002.opus'),
        note('WhatsApp Audio 2026-12-21 at 9.30.00.opus')
      ])
    ),
    [
      'WhatsApp Audio 2026-12-21 at 9.30.00.opus',
      'WhatsApp Audio 2026-12-21 at 22.00.00.opus',
      'PTT-20261222-WA0002.opus',
      'PTT-20261222-WA0010.opus'
    ]
  )
})

test('the text names each note with its day and hour, and says which one could not be read', () => {
  const text = voiceNotesText(
    [
      note('WhatsApp Audio 2026-12-22 at 10.15.30.opus', 'Ci vediamo alle nove.'),
      note('PTT-20261221-WA0001.opus', null)
    ],
    words
  )
  assert.equal(
    text,
    'Vocale 1 di 2 · lunedì 21 dicembre 2026 · PTT-20261221-WA0001.opus\n[Questo vocale non si legge.]\n\n' +
      'Vocale 2 di 2 · martedì 22 dicembre 2026, 10:15 · WhatsApp Audio 2026-12-22 at 10.15.30.opus\nCi vediamo alle nove.'
  )
  assert.match(voiceNotesText([note('a.ogg')], words), /^Vocale · giovedì 24 dicembre 2026, 08:05 · a\.ogg\nciao$/)
})

test('recordings picked together become one group, in the place of the first', () => {
  const files = ['conto.pdf', 'b.opus', 'nota.txt', 'a.m4a'].map((name) => ({ name, type: '' }))
  assert.deepEqual(
    groupRecordings(files).map((group) => group.map(({ name }) => name)),
    [['conto.pdf'], ['b.opus', 'a.m4a'], ['nota.txt']]
  )
  assert.deepEqual(groupRecordings(files.slice(0, 2)).length, 2)
})

test('voice notes offer to be summed up', () => {
  assert.equal(isVoiceNoteName('PTT-20261222-WA0003.OPUS'), true)
  assert.equal(isVoiceNoteName('riunione.m4a'), false)
  assert.equal(documentActionOf('PTT-20261222-WA0003.opus', 'Vocale\nIl contratto è pronto'), 'voice')
  assert.equal(documentActionOf(words.group(3), 'Vocale 1 di 3'), 'voice')
})
