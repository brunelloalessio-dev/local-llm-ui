// The cards asked aloud: which short phrases are requests, and what an answer left out.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { numbersSaid } from '../src/shared/spokenNumbers'
import { backTomorrow, cardsLanguage, missingAloud, quizWord, type QuizWord } from '../src/shared/voiceQuiz'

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

test('only a whole number counts, never a part of a word or of a longer number', () => {
  const said: [string, string, string[]][] = [
    // Inside other words.
    ['gli eventi di sempre', 'Nel 20', []],
    ['nessuno, dei seicento, è dovuto', '06, 01, 02', []],
    ['very often, attention', '10', []],
    ['sono molto attento', '10', []],
    ['un cane', '1', []],
    // Inside longer numbers.
    ['ventidue', '20, 02', []],
    ['venti due', '20, 02', []],
    ['millequattrocentonovantadue', '1000, 400, 92', []],
    ['sixteen forty-eight', '16, 48', []],
    ['nel mille seicento quarantotto', '48, 600, 1000', []],
    ['one thousand six hundred and forty-eight', '48, 600, 40', []],
    // By themselves.
    ['il sei e il dodici', '06/12', ['06', '12']],
    ['venti, trenta', '20 o 30', ['20', '30']],
    ['venti trenta', '20 o 30', ['20', '30']],
    ['centotto, ventitré e centottantuno', '108, 23, 181', ['108', '23', '181']],
    ['cento otto e duemila ventuno', '108 nel 2021', ['108', '2021']],
    ['one thousand six hundred forty-eight', '1648', ['1648']],
    ['trentamila soldati', '30.000 soldati', ['30000']],
    ['zero', '0', ['0']],
    ['nove', '1234567890', []],
    ['trentun giorni', '31 giorni', ['31']],
    ['ventunmila', '21.000', ['21000']],
    ['sixteen forty-eight', '1648', ['1648']],
    ['nineteen oh five, twenty twenty six', '1905 e 2026', ['1905', '2026']],
    ['nineteen hundred', '1900', ['1900']],
    ['a hundred', '100', ['100']],
    // In digits, however the dictation writes them.
    ['300000', '300.000', ['300000']],
    ['300mila', '300.000', ['300000']],
    ['300.000', '300 mila', ['300000']]
  ]
  for (const [phrase, card, found] of said) assert.deepEqual(numbersSaid(phrase, card), found, `${phrase} / ${card}`)
  assert.deepEqual(missingAloud({ question: 'Quanti?', answer: '30.000 soldati' }, 'trentamila soldati'), [])
})

test('a short answer is right only when it was said', () => {
  const said: [string, string, string, boolean][] = [
    ['Quante sono le note?', '7', 'non lo so', false],
    ['Quante sono le note?', '7', 'cinque', false],
    ['Quante sono le note?', '7', 'sono sette', true],
    ['Quante sono le note?', '7', '7', true],
    ['Quante sono le note?', '7', '', false],
    ['Quanti pianeti ci sono?', '8 pianeti', 'otto', true],
    ['Quanto è lungo?', '7 km', 'sette chilometri', true],
    ['Quante lune ha la Terra?', '1', 'Una.', true],
    ['Il metallo più nobile?', 'Oro', 'argento', false],
    ['Il metallo più nobile?', 'Oro', 'moro', false],
    ['Il metallo più nobile?', 'L’oro', 'credo l’oro', true],
    ['Il segno della somma?', '+', 'meno', false],
    ['La Terra gira?', 'Sì', 'no', false],
    ['La Terra gira?', 'Sì', 'Sì.', true],
    ['È più grande Giove o Saturno?', 'Giove', 'Saturno', false],
    ['È più grande Giove o Saturno?', 'Giove', 'Giove', true]
  ]
  for (const [question, answer, words, right] of said)
    assert.deepEqual(missingAloud({ question, answer }, words), right ? [] : [answer], `${answer} / ${words}`)
})

test('a number with its thousands apart is one number, and is shown as the card writes it', () => {
  const card = { question: 'Quanto è veloce la luce?', answer: '300.000 km/s' }
  for (const said of ['trecentomila chilometri', '300000', '300 mila', 'three hundred thousand'])
    assert.deepEqual(missingAloud(card, said), [], said)
  assert.deepEqual(missingAloud(card, 'trecento'), ['300.000'])
  assert.deepEqual(missingAloud({ question: 'Quanto dura?', answer: '31 giorni' }, 'trentun giorni'), [])
})

test('a verdict may begin with «no», and the answer of the card is never a request', () => {
  for (const phrase of ['No, non la sapevo', 'Sbagliato', 'No, sbagliata', 'No, da ripassare', 'No, I didn’t know it'])
    assert.equal(quizWord(phrase, ALL), 'again', phrase)
  const asked: [string, QuizWord][] = [
    ['Basta', 'stop'],
    ['Passo', 'show'],
    ['Come', 'repeat']
  ]
  for (const [phrase, word] of asked) {
    assert.equal(quizWord(phrase, ALL, { question: 'Che parola manca?', answer: phrase }), null, phrase)
    assert.equal(quizWord(phrase, ALL, { question: 'Chi scrisse il Principe?', answer: 'Machiavelli' }), word, phrase)
  }
  assert.equal(quizWord('Non lo so', ALL, { question: 'Quante sono le note?', answer: '7' }), 'show')
})

test('the cards are read in their own language, told by all those of the chat', () => {
  const english = [
    { question: 'What is the capital of France?', answer: 'Paris' },
    { question: 'Who was the author of the Prince?', answer: 'Machiavelli' },
    { question: 'Where is the Nile?', answer: 'In the north of Africa' }
  ]
  assert.equal(cardsLanguage([{ studyCards: english }], 'it'), 'en')
  assert.equal(cardsLanguage([{}, { studyCards: english.slice(0, 1) }, { studyCards: english.slice(1) }], 'it'), 'en')
  // Too little to tell: the one of the screen.
  assert.equal(cardsLanguage([{ studyCards: [{ question: 'H2O?', answer: 'Acqua' }] }], 'it'), 'it')
  assert.equal(cardsLanguage([], 'en'), 'en')
})

test('how many come back tomorrow is counted on what the computer remembers, or not said', () => {
  const now = new Date(2026, 11, 24, 22).getTime()
  const plan = (i: number, days: number) => ({
    i,
    stability: 1,
    difficulty: 5,
    due: new Date(2026, 11, 24 + days, 9).getTime(),
    last: now,
    reps: 1,
    lapses: 0
  })
  const message = { id: 'm', studyPlan: [plan(0, 1), plan(1, 3), plan(2, 1)] }
  const chats = [{ id: 'c', messages: [message] }] as unknown as Parameters<typeof backTomorrow>[1]
  const places = (...indexes: number[]) => indexes.map((index) => ({ conversationId: 'c', messageId: 'm', index }))
  assert.equal(backTomorrow(places(0, 1, 2), chats, now), 2)
  assert.equal(backTomorrow(places(1), chats, now), 0)
  // A card the computer says nothing about, or a chat gone meanwhile.
  assert.equal(backTomorrow(places(0, 3), chats, now), null)
  assert.equal(backTomorrow(places(0), [], now), null)
})
