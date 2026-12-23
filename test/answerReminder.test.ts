// «Ricordamelo» under an answer: the words and the day found in it (`shared/answerReminder.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { receivedReminder, reminderIn } from '../src/shared/answerReminder'

const NOW = new Date(2026, 11, 23)
const read = (text: string) => reminderIn(text, 'Bollo della Panda', NOW)

test('the sentence with the first day to come, and that day', () => {
  assert.deepEqual(read('Ecco.\n\n- **Il bollo** si paga entro il 31 gennaio 2027. Costa 180 euro.'), {
    title: 'Il bollo si paga entro il 31 gennaio 2027',
    day: '2027-01-31'
  })
  assert.equal(read('Hai comprato l’auto il 3/5/2019. La revisione è il 12/03/2027.').day, '2027-03-12')
})

test('a day without its year is the next one to come', () => {
  assert.equal(read('Si paga il 31 gennaio.').day, '2027-01-31')
  assert.equal(read('Si paga il 24 dicembre.').day, '2026-12-24')
  assert.equal(read('It is due on January 31st.').day, '2027-01-31')
  assert.equal(read('It is due on March 5, 2028, at noon.').day, '2028-03-05')
  assert.equal(read('Il 29 febbraio.').day, '2028-02-29')
  assert.equal(read('Scade il 31 gennaio del 2028.').day, '2028-01-31')
  assert.equal(read('Due by 31 January, 2028.').day, '2028-01-31')
})

test('without a day to come it takes the title of the chat, and the day is left to the person', () => {
  for (const text of [
    'Dipende dalla regione.',
    'È successo il 3 maggio 1990.',
    'Il 31 febbraio non c’è.',
    '```\n1/2/2027\n```'
  ])
    assert.deepEqual(read(text), { title: 'Bollo della Panda', day: '' }, text)
})

test('what the page sends is checked', () => {
  const good = { title: ' Bollo ', day: '2027-01-31', before: 7 }
  assert.deepEqual(receivedReminder(good), { title: 'Bollo', day: '2027-01-31', before: 7 })
  for (const wrong of [
    null,
    { ...good, title: ' ' },
    { ...good, day: '2027-02-31' },
    { ...good, before: -1 },
    { ...good, before: '7' }
  ])
    assert.equal(receivedReminder(wrong), null)
})
