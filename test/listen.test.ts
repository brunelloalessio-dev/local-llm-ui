// Listening to a document (`shared/listen.ts`): its sentences, where they are on the page, and where to start again.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  bare,
  languageOfText,
  listenKey,
  minutesLeft,
  placeOfSentence,
  readPlaces,
  sentencesOf,
  sentenceWith,
  withPlace
} from '../src/shared/listen'

const texts = (text: string) => sentencesOf(text, 'it').map((sentence) => sentence.text)

test('a page is cut at its sentences, not at a shortened word or a number', () => {
  assert.deepEqual(texts('Vedi l’art. 5 del contratto. Il dott. Rossi paga 1.200,50 euro! Va bene?'), [
    'Vedi l’art. 5 del contratto.',
    'Il dott. Rossi paga 1.200,50 euro!',
    'Va bene?'
  ])
})

test('a browser that cannot cut sentences by itself gets the same ones', () => {
  const text = 'Vedi l’art. 5 del contratto. Il dott. Rossi paga 1.200,50 euro! Va bene? «Certo.» Poi basta.'
  const wanted = texts(text)
  const { Segmenter } = Intl
  try {
    Reflect.deleteProperty(Intl, 'Segmenter')
    assert.deepEqual(texts(text), wanted)
  } finally {
    Object.assign(Intl, { Segmenter })
  }
})

test('lines broken at the margin are joined, titles and lists are not', () => {
  const text =
    'Il faro\nUna lente raccoglie la luce della lampada in un fascio\nche si vede da lontano. Poi gira.\n- pane\n- latte'
  assert.deepEqual(texts(text), [
    'Il faro',
    'Una lente raccoglie la luce della lampada in un fascio che si vede da lontano.',
    'Poi gira.',
    '- pane',
    '- latte'
  ])
})

test('every sentence knows its page, and a book skips the list of chapters', () => {
  const pdf = sentencesOf('[pagina 1]\nUno. Due.\n\n[pagina 3]\nTre.', 'it')
  assert.deepEqual(
    pdf.map(({ text, page, part, before }) => [text, page, part, before]),
    [
      ['Uno.', 1, 0, 0],
      ['Due.', 1, 0, 4],
      ['Tre.', 3, 1, 0]
    ]
  )
  const book = sentencesOf('Libro: «Prova».\nCapitoli: 1) Uno\n\n[capitolo 1]\nInizia qui.', 'it')
  assert.deepEqual(
    book.map(({ text, page }) => [text, page]),
    [['Inizia qui.', 1]]
  )
})

test('a very long sentence is said in pieces, with every word once', () => {
  const long = `${'parola lunga, '.repeat(100)}fine.`
  const pieces = sentencesOf(long, 'it')
  assert.ok(pieces.length > 2 && pieces.every(({ text }) => text.length <= 380))
  assert.equal(pieces.map(({ text }) => bare(text)).join(''), bare(long))
})

test('a sentence is found on the page also with other spaces, and the right one of two equal ones', () => {
  const [, second, third] = sentencesOf('Va bene. Altro qui. Va bene.', 'it')
  assert.deepEqual(placeOfSentence(bare('Va  bene.\nAltro\nqui. Va bene.'), third), { start: 16, end: 23 })
  assert.equal(placeOfSentence('altrotesto', second), null)
})

test('listening starts from the words selected, on their page', () => {
  const all = sentencesOf('[pagina 1]\nVa bene così. Poi altro.\n\n[pagina 2]\nVa bene così. Ultima frase lunga.', 'it')
  assert.equal(sentenceWith(all, { text: 'bene così', page: 2 }), 2)
  assert.equal(sentenceWith(all, { text: 'frase lunga', page: 2 }), 3)
  // Over the end of a sentence: the one it starts in.
  assert.equal(sentenceWith(all, { text: 'così. Poi altro.', page: 1 }), 0)
  assert.equal(sentenceWith(all, { text: 'non c’è', page: 9 }), -1)
})

test('listening from a selection takes the nearest of the same words, and never gives up on a row of signs', () => {
  // A contract without pages: «Il conduttore» opens three articles.
  const text = 'Il conduttore paga.\nIl locatore ripara.\nIl conduttore avvisa.\n-----\nIl conduttore firma.'
  const all = sentencesOf(text, 'it')
  assert.equal(all.length, 4)
  const third = bare(text.slice(0, text.lastIndexOf('Il conduttore'))).length
  assert.equal(sentenceWith(all, { text: 'Il conduttore', before: third }), 3)
  assert.equal(sentenceWith(all, { text: 'Il conduttore', before: 0 }), 0)
  // Over the row of signs, which is not a sentence.
  const signs = text.indexOf('avvisa')
  assert.equal(sentenceWith(all, { text: text.slice(signs, signs + 20), before: bare(text.slice(0, signs)).length }), 2)
})

test('the language comes from the words of the document', () => {
  assert.equal(
    languageOfText('Il faro è sulla costa: la luce della lampada che gira per i marinai. Il mare è il mare.', 'en'),
    'it'
  )
  assert.equal(languageOfText('The light of the lamp is for the sailors and the sea is that of the coast.', 'it'), 'en')
  assert.equal(languageOfText('1 2 3', 'en'), 'en')
})

test('the place of a document is remembered, the latest first, and forgotten at the end', () => {
  const [one, two] = [listenKey('a.pdf', 'abc'), listenKey('b.pdf', 'abc')]
  const places = withPlace(withPlace(withPlace([], one, 4), two, 9), one, 5)
  assert.deepEqual(places, [
    { key: one, at: 5 },
    { key: two, at: 9 }
  ])
  assert.deepEqual(withPlace(places, one, null), [{ key: two, at: 9 }])
  assert.deepEqual(readPlaces(JSON.stringify(places)), places)
  assert.deepEqual(readPlaces('[{"key":1,"at":2},{"key":"x","at":-1},{"key":"y","at":1.5}]'), [])
  assert.deepEqual(readPlaces('no'), [])
})

test('the time left follows the speed', () => {
  const all = sentencesOf('Una frase di prova di una certa lunghezza. '.repeat(200), 'it')
  assert.ok(minutesLeft(all, 0, 1) > minutesLeft(all, 0, 2))
  assert.equal(minutesLeft(all, all.length - 1, 1), 1)
})
