// What a meeting decided and left to do (`shared/minutes.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { documentActionOf } from '../src/shared/documentAction'
import { en } from '../src/shared/lingue/en'
import { it } from '../src/shared/lingue/it'
import {
  asksMinutes,
  carriedMinutes,
  dayMeant,
  joinedMinutes,
  meetingDay,
  minutesForModel,
  minutesFrom,
  minutesPart,
  receivedMinutes,
  taskLine
} from '../src/shared/minutes'
import { quoteFinder } from '../src/shared/quoteCheck'

/** A Wednesday. */
const DAY = new Date(2026, 11, 16)
const TEXT =
  'Buongiorno. Allora partiamo con il preventivo di Rossi, siamo tutti d’accordo. Marta manda il preventivo firmato ' +
  'entro venerdì. Poi qualcuno deve chiamare il Comune per il permesso. Potremmo anche cambiare sede, ma vediamo.'
const read = (value: object, text = TEXT) => minutesPart(JSON.stringify(value), text, quoteFinder(text), DAY)
const task = (cosa: string, parole: string, chi = '', quando = '') => ({ cosa, chi, quando, parole })

test('a task is kept only with the words of the text, with who and by when', () => {
  const part = read({
    riassunto: 'Si parla del preventivo.',
    decisioni: [{ cosa: 'Si parte con il preventivo di Rossi', parole: 'partiamo con il preventivo di Rossi' }],
    compiti: [
      task(
        'Mandare il preventivo firmato',
        'Marta manda il preventivo firmato entro venerdì',
        'Marta',
        'entro venerdì'
      ),
      task('Chiamare il Comune', 'qualcuno deve chiamare il Comune per il permesso', 'Paolo', 'entro lunedì'),
      // ! Never said: neither the sentence nor the task.
      task('Prenotare la sala', 'Luca prenota la sala per gennaio', 'Luca')
    ]
  })!
  assert.deepEqual(
    part.tasks.map(({ what, who, when, day }) => [what, who, when, day]),
    [
      ['Mandare il preventivo firmato', 'Marta', 'entro venerdì', '2026-12-18'],
      // A name and a day that nobody said are dropped, the task stays.
      ['Chiamare il Comune', '', '', '']
    ]
  )
  assert.deepEqual(
    part.decisions.map(({ what }) => what),
    ['Si parte con il preventivo di Rossi']
  )
})

test('a real sentence does not carry an invented task: its own words take the place', () => {
  const part = read({
    riassunto: '',
    decisioni: [],
    compiti: [task('Comprare una stampante nuova', 'qualcuno deve chiamare il Comune per il permesso')]
  })!
  assert.equal(part.tasks[0].what, 'Qualcuno deve chiamare il Comune per il permesso')
})

test('what a sentence is about may be in the one before', () => {
  const text = 'Poi c’è il permesso del Comune. Quello lo chiede Paolo, che conosce l’ufficio.'
  const quote = 'Quello lo chiede Paolo, che conosce l’ufficio'
  const part = read({ riassunto: '', decisioni: [], compiti: [task('chiedere il permesso', quote, 'Paolo')] }, text)!
  assert.equal(part.tasks[0].what, 'Chiedere il permesso')
})

test('the days are counted from the meeting, by the program', () => {
  assert.equal(dayMeant('entro venerdì', DAY), '2026-12-18')
  assert.equal(dayMeant('domani', DAY), '2026-12-17')
  assert.equal(dayMeant('entro il 15 gennaio', DAY), '2027-01-15')
  for (const vague of ['', 'presto', 'appena possibile', 'prima di Natale o dopo'])
    assert.equal(dayMeant(vague, DAY), '', vague)
  const day = (name: string, text: string) => meetingDay(name, text, new Date(2026, 11, 23))?.toDateString()
  assert.equal(day('Riunione 2026-12-16 15.04.wav', ''), DAY.toDateString())
  assert.equal(
    day('verbale.pdf', 'Verbale della riunione del 10 novembre 2026.'),
    new Date(2026, 10, 10).toDateString()
  )
  // The day of a task is not that of the meeting, and nobody meets in the future.
  assert.equal(day('verbale.pdf', 'Marta paga entro il 10 novembre 2026.'), undefined)
  assert.equal(day('verbale.pdf', 'Ci vediamo il 10 gennaio 2027.'), undefined)
  // Not knowing when it was, «venerdì» is no day; a day written whole is.
  assert.equal(dayMeant('entro venerdì', null, DAY), '')
  assert.equal(dayMeant('entro il 15 gennaio', null, DAY), '2027-01-15')
})

test('what cannot be read is said, and two parts do not repeat a task', () => {
  assert.equal(minutesPart('non lo so', TEXT, quoteFinder(TEXT), DAY), null)
  assert.equal(read({ riassunto: 'x' }), null)
  const part = read({
    riassunto: 'Uno.',
    decisioni: [],
    compiti: [task('Chiamare il Comune', 'qualcuno deve chiamare il Comune')]
  })!
  const { summary, card } = joinedMinutes('Riunione.wav', [part, part])
  assert.equal(card.tasks.length, 1)
  assert.equal(summary, 'Uno.\n\nUno.')
  assert.match(minutesForModel(summary, card), /Da fare:\n- Chiamare il Comune$/)
  assert.deepEqual(minutesFrom(JSON.parse(JSON.stringify(card))), card)
  assert.equal(minutesFrom({ tasks: 'x' }), undefined)
  assert.equal(taskLine({ what: 'Chiamare', who: 'Ada', when: 'entro lunedì' }), 'Chiamare (Ada, entro lunedì)')
  // A click names only the tasks there are.
  assert.deepEqual(receivedMinutes({ tasks: [0, 0, 7, 'x'], list: true }, card), { tasks: [0], before: null })
  assert.deepEqual(receivedMinutes({ tasks: [0], before: 1 }, card), { tasks: [0], before: 1 })
  for (const wrong of [null, { tasks: [9], list: true }, { tasks: [0] }, { tasks: [0], before: -1 }])
    assert.equal(receivedMinutes(wrong, card), null)
})

test('one sentence may give two tasks, and a figure of the model gives way to the words of the text', () => {
  const text = 'Paolo manda il verbale e Anna prenota la sala. Bisogna pagare 50 euro al custode.'
  const quote = 'Paolo manda il verbale e Anna prenota la sala'
  const part = read(
    {
      riassunto: '',
      decisioni: [],
      compiti: [
        task('Mandare il verbale', quote),
        task('Prenotare la sala', quote),
        task('Pagare 500 euro al custode', 'Bisogna pagare 50 euro al custode')
      ]
    },
    text
  )!
  const { card } = joinedMinutes('verbale', [part])
  assert.deepEqual(
    card.tasks.map(({ what }) => what),
    ['Mandare il verbale', 'Prenotare la sala', 'Bisogna pagare 50 euro al custode']
  )
  // Read again, what was already added stays added.
  const used = { ...card, tasks: card.tasks.map((one, at) => (at === 1 ? { ...one, reminded: '2027-01-10' } : one)) }
  assert.deepEqual(
    carriedMinutes(card, used).tasks.map(({ reminded }) => reminded),
    [undefined, '2027-01-10', undefined]
  )
  assert.equal(carriedMinutes({ ...card, tasks: card.tasks.slice(0, 1) }, used).tasks.length, 2)
})

test('the requests of the buttons are recognised in both languages, and a fine is not a meeting', () => {
  for (const { allegati, casella } of [it, en]) {
    assert.equal(asksMinutes(allegati.riassumiAudio), true)
    assert.equal(asksMinutes(casella.documentAction.minutes.request), true)
    assert.equal(asksMinutes(casella.documentAction.todo.request), false)
    assert.equal(asksMinutes(casella.documentAction.voice.request), false)
  }
  for (const other of ['Cosa devo fare oggi?', 'Riassumi questo documento', 'Quando è la riunione?'])
    assert.equal(asksMinutes(other), false, other)
  assert.equal(documentActionOf('Riunione 2026-12-16 15.04.wav', 'Buongiorno'), 'minutes')
  assert.equal(documentActionOf('assemblea.docx', 'Verbale dell’assemblea del 3 marzo'), 'minutes')
  assert.notEqual(documentActionOf('multa.pdf', 'Polizia locale. Verbale n. 4471'), 'minutes')
})
