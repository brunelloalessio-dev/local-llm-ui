// The sound of some voice notes, put together, and where each sentence of their text starts in it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sweepPlan } from '../src/shared/meetings'
import { joinWavs, placedTimes } from '../src/shared/voiceSound'
import { encodeWav } from '../src/shared/wav'

test('the times of each note move to its place in the text and in the sound', () => {
  const text = 'Vocale 1\nCiao. Bene.\n\nVocale 2\nA domani.'
  const times = placedTimes(text, [
    {
      text: 'Ciao. Bene.',
      times: [
        [0, 0],
        [6, 2]
      ],
      seconds: 3
    },
    { text: 'A domani.', times: [[0, 1]], seconds: 4 }
  ])
  assert.deepEqual(times, [
    [9, 0],
    [15, 2],
    [31, 4]
  ])
})

test('a note without times keeps its length, and one with spaces around is found all the same', () => {
  const times = placedTimes('A\nUno.\n\nB\nDue.', [
    { text: 'Uno.', seconds: 2 },
    { text: '  Due.', times: [[2, 0.5]], seconds: 1 }
  ])
  assert.deepEqual(times, [[10, 2.5]])
  assert.equal(placedTimes('niente', [{ text: 'altro', times: [[0, 0]], seconds: 1 }]), undefined)
})

test('the sounds are joined one after the other', () => {
  const one = encodeWav([Int16Array.from([1, 2])], 16_000)
  const two = encodeWav([Int16Array.from([3])], 16_000)
  assert.deepEqual(joinWavs([one, two], 16_000), encodeWav([Int16Array.from([1, 2, 3])], 16_000))
})

test('the sound of a voice note goes after its days, even while its chat is there', () => {
  const day = 86_400_000
  const files = [
    { name: 'voice-old.wav', written: 0 },
    { name: 'voice-new.wav', written: 30 * day },
    { name: 'meeting.wav', written: 0 }
  ]
  const { remove } = sweepPlan(files, {
    named: new Map(files.map(({ name }) => [name, 'c'])),
    chats: new Set(['c']),
    owners: {},
    before: 0,
    voiceBefore: 20 * day
  })
  assert.deepEqual(remove, ['voice-old.wav'])
})
