// The cards asked aloud: which short phrases are requests, and what an answer left out.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { missingAloud, quizWord, type QuizWord } from '../src/shared/voiceQuiz'

const ALL: QuizWord[] = ['stop', 'repeat', 'show', 'again', 'knew']

test('short phrases are requests, in both languages, and longer ones are answers', () => {
  const said: [string, QuizWord][] = [
    ['La sapevo.', 'knew'],
    ['Sì', 'knew'],
    ['I knew it', 'knew'],
    ['Da ripassare', 'again'],
    ['Non la sapevo!', 'again'],
    ['Review again', 'again'],
    ['Non lo so', 'show'],
    ['I don’t know', 'show'],
    ['Ripeti la domanda', 'repeat'],
    ['Basta così', 'stop']
  ]
  for (const [phrase, word] of said) assert.equal(quizWord(phrase, ALL), word, phrase)
  for (const phrase of ['Non lo so di preciso, forse nel 1648', 'Nel 1648', 'Il passo del Brennero', ''])
    assert.equal(quizWord(phrase, ALL), null, phrase)
  // Only the ones that count at that moment.
  assert.equal(quizWord('Sì', ['show', 'repeat']), null)
})

test('what was missing is found, and a year said in words is the year', () => {
  const card = { question: 'Quando fu la pace di Westfalia?', answer: 'Nel 1648, a Münster e Osnabrück' }
  assert.deepEqual(missingAloud(card, 'nel milleseicentoquarantotto, credo'), ['Münster', 'Osnabrück'])
  assert.deepEqual(missingAloud(card, 'mille seicento quarantotto a Munster e Osnabruck'), [])
  assert.deepEqual(missingAloud(card, ''), ['1648', 'Münster', 'Osnabrück'])
})
