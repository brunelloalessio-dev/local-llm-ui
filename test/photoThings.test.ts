// The three things photographed that are not papers: an exercise, a fridge and a sign.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  asksHints,
  checkResult,
  copiedRight,
  exerciseFrom,
  exerciseRead,
  tellsResult,
  writtenExercise
} from '../src/shared/exercise'
import { asksFridge, fridgeRead, fridgeText, toBuy } from '../src/shared/fridge'
import { TESTI } from '../src/shared/lingue/index'
import { asksSign, signRead, signText } from '../src/shared/signs'

const START = 'Parti da qui.'
/** What the model answers about an exercise. */
const exercise = (more: Record<string, unknown>) => ({
  testo: '3x + 5 = 20',
  tipo: 'equazione',
  espressione: '3x + 5 = 20',
  risultato: 'x = 5',
  indizi: ['Porta il 5 dall’altra parte.', 'Dividi per 3.', 'Quindi x = 5.'],
  ...more
})

test('the words ask for the right thing, and ordinary requests do not', () => {
  for (const text of [
    'Aiutami ma non dirmelo',
    'dammi un indizio',
    'aiutami senza dirmi il risultato',
    'give me a hint'
  ])
    assert.ok(asksHints(text), text)
  for (const text of ['Risolvi questo', 'Non mi piace', 'cosa mi è arrivato?']) assert.ok(!asksHints(text), text)
  for (const text of [
    'Cosa cucino con questo?',
    'cosa posso cucinare',
    'ricette con quello che vedi',
    'What can I cook?'
  ])
    assert.ok(asksFridge(text), text)
  assert.ok(!asksFridge('Quanto costa questo?'))
  for (const text of ['Traduci il menu', 'Translate this', 'cosa c’è scritto?']) assert.ok(asksSign(text, 'it'), text)
  assert.ok(!asksSign('Descrivi la foto', 'it'))
  // Another language is asked to the model as usual.
  for (const text of ['Traduci in francese', 'traducilo in inglese', 'translate this into German'])
    assert.ok(!asksSign(text, 'it'), text)
  assert.ok(asksSign('Traduci in italiano', 'it') && asksSign('Translate into English', 'en'))
  for (const text of ['Riassumi senza darmi troppi dettagli', 'Leggi senza dirmi i nomi'])
    assert.ok(!asksHints(text), text)
  assert.ok(!asksFridge('Cosa preparo per l’appuntamento?') && asksFridge('Cosa preparo per cena?'))
})

test('an exercise written in the message is found, and a hint asked about something else is not one', () => {
  assert.equal(writtenExercise('Aiutami, ma non dirmelo: 3x + 5 = 20'), '3x + 5 = 20')
  assert.equal(writtenExercise('3x + 5 = 20. Aiutami ma non dirmelo'), '3x + 5 = 20.')
  assert.match(writtenExercise('Aiutami con 3x + 5 = 20 ma non dirmelo'), /3x \+ 5 = 20/)
  assert.equal(
    writtenExercise('Un treno fa 120 km in 1,5 ore, a che velocità va? Dammi un indizio'),
    'Un treno fa 120 km in 1,5 ore, a che velocità va?'
  )
  // The minus belongs to the exercise, and a number outside it does not take its place.
  assert.equal(writtenExercise('Aiutami ma non dirmelo: -3x + 5 = 20'), '-3x + 5 = 20')
  assert.equal(writtenExercise('Aiutami ma non dirmelo - 3x + 5 = 20'), '3x + 5 = 20')
  assert.match(writtenExercise('Esercizio 12: aiutami con 3x + 5 = 20 ma non dirmelo'), /3x \+ 5 = 20/)
  assert.match(writtenExercise('Aiutami con 3x + 5 = 20 ma non dirmelo, ho 10 minuti'), /3x \+ 5 = 20/)
  // A number alone makes no exercise, and one too long would lose its question.
  assert.equal(writtenExercise('Dammi un indizio sul film del 1994'), '')
  assert.equal(writtenExercise(`Aiutami ma non dirmelo: 3x = 15 ${'e poi '.repeat(300)}`), '')
  for (const text of ['Dammi un indizio', 'Dammi un indizio su come finisce il film', '3x + 5 = 20'])
    assert.equal(writtenExercise(text), '', text)
})

test('a figure the model copied wrong is noticed, and none of its own steps is', () => {
  assert.ok(copiedRight('3x + 5 = 20', '3x + 5 = 20'))
  assert.ok(copiedRight('120 / 1.5', 'Un treno fa 120 km in 1,5 ore'))
  assert.ok(!copiedRight('3x + 5 = 26', '3x + 5 = 20'))
})

test('a hint that gives the result away is not shown, one that says a number of the exercise is', () => {
  const read = exerciseRead(exercise({}), START)
  assert.deepEqual(read?.hints, ['Porta il 5 dall’altra parte.', 'Dividi per 3.'])
  assert.deepEqual([read?.result, read?.values, read?.sure], ['x = 5', [5], true])
  assert.ok(tellsResult('Ottieni 15 diviso 3, che fa cinque.', [5], '3x = 15'))
  assert.ok(tellsResult('La velocità è 80 km/h', [80], '120 km in 1,5 ore'))
  assert.ok(!tellsResult('Dividi i chilometri per le ore.', [80], '120 km in 1,5 ore'))
  // Every hint thrown away: there is still one to begin with.
  assert.deepEqual(exerciseRead(exercise({ indizi: ['x vale 5', 'La x = 5'] }), START)?.hints, [START])
})

test('the program works the result out: when it differs from the model’s, both are kept out of the hints', () => {
  const read = exerciseRead(exercise({ risultato: 'x = 6', indizi: ['Togli 5.', 'La x è 6.', 'La x è 5.'] }), START)
  assert.deepEqual([read?.values, read?.sure, read?.hints], [[5], false, ['Togli 5.']])
  const word = exercise({
    testo: 'Un treno fa 120 km in 1,5 ore. A che velocità va?',
    tipo: 'conto',
    espressione: '120 / 1.5',
    risultato: '80 km/h',
    indizi: ['Cosa vuol dire velocità?']
  })
  assert.deepEqual([exerciseRead(word, START)?.values, exerciseRead(word, START)?.sure], [[80], true])
  const two = exercise({
    testo: 'x^2-5x+6=0',
    espressione: 'x^2-5x+6=0',
    risultato: 'x = 2 e x = 3',
    indizi: ['Scomponi.']
  })
  assert.deepEqual([exerciseRead(two, START)?.values, exerciseRead(two, START)?.sure], [[2, 3], true])
  // Nothing to work out: the result is the model's alone.
  const other = exerciseRead(exercise({ tipo: 'altro', espressione: '', risultato: '12 cm' }), START)
  assert.deepEqual([other?.values, other?.sure], [[12], false])
  assert.equal(exerciseRead({}, START), null)
})

test('one’s own result is checked however it is written', () => {
  assert.equal(checkResult([5], 'x = 5'), 'right')
  assert.equal(checkResult([5], '6'), 'wrong')
  assert.equal(checkResult([5], 'non lo so'), 'wrong')
  assert.equal(checkResult([2, 3], '2'), 'part')
  assert.equal(checkResult([2, 3], 'x1 = 3 e x2 = 2'), 'right')
  assert.equal(checkResult([2, 3], '2, 3 e 4'), 'wrong')
  assert.equal(checkResult([10 / 3], '3,33'), 'right')
  assert.equal(checkResult([10 / 3], '10/3'), 'right')
  assert.equal(checkResult([10 / 3], '3'), 'wrong')
  assert.equal(checkResult([-4], '-4'), 'right')
  assert.equal(checkResult([-4], '4'), 'wrong')
})

test('a saved exercise is read back, a broken one is not', () => {
  const read = exerciseRead(exercise({}), START)
  assert.deepEqual(exerciseFrom(JSON.parse(JSON.stringify(read))), read)
  assert.equal(exerciseFrom({ text: 'x', hints: [], values: [] }), undefined)
})

/** A recipe as the model writes it. */
const recipe = (titolo: string, ingredienti: string[]) => ({
  titolo,
  persone: 2,
  ingredienti,
  passi: [{ testo: 'Cuoci tutto', minuti: 10 }]
})

test('what is not in the photo is said and goes in the list, whatever the model claims', () => {
  const fridge = fridgeRead(
    {
      visti: ['uova', 'zucchine', 'latte', 'pollo', 'parmigiano'],
      ricette: [
        recipe('Curry', ['300 g di petto di pollo', '200 ml di latte di cocco', '1 cipolla', 'Sale q.b.']),
        recipe('Frittata', ['4 uova', '1 zucchina', '30 g di parmigiano', '1 cucchiaio di olio'])
      ]
    },
    'it'
  )!
  // The one with nothing to buy comes first.
  assert.deepEqual(
    fridge.recipes.map(({ recipe: { title }, missing }) => [title, missing]),
    [
      ['Frittata', []],
      ['Curry', ['latte di cocco', 'cipolla']]
    ]
  )
  assert.deepEqual(toBuy(fridge), ['latte di cocco', 'cipolla'])
  const said = fridgeText(fridge, TESTI.it.paper.answer.fridge)
  assert.match(said, /Nella foto vedo: uova, zucchine/)
  assert.match(said, /Hai già tutto\./)
  assert.match(said, /Nella foto non c’è: \*\*latte di cocco, cipolla\*\*/)
  assert.equal(said.match(/```ricetta\n\{/g)?.length, 2)
  assert.equal(fridgeRead({ visti: [], ricette: [recipe('X', ['1 uovo'])] }, 'it'), null)
})

test('every translated line stays under its own, and a number made up is marked', () => {
  const data = {
    lingua: 'francese',
    righe: [
      { originale: 'Soupe à l’oignon 9,50', traduzione: 'Zuppa di cipolle' },
      { originale: '[Clic](http://a.test) **Deux œufs**', traduzione: '2 uova' },
      { originale: 'Steak frites 18,00', traduzione: 'Bistecca con patatine 28,00' },
      { originale: 'Menu', traduzione: 'Menu' }
    ]
  }
  const lines = signRead(data, 'it')!
  assert.deepEqual(
    lines.map(({ doubt }) => Boolean(doubt)),
    [false, false, true, false]
  )
  const said = signText(lines, 'da controllare').split('\n\n')
  assert.equal(said[0], '**Soupe à l’oignon 9,50**  \nZuppa di cipolle')
  assert.doesNotMatch(said[1], /[[\]]/)
  assert.match(said[2], /28,00 \*\(da controllare\)\*$/)
  assert.equal(said[3], '**Menu**')
  // Already in the language of who reads: nothing to translate.
  assert.equal(signRead({ ...data, lingua: 'Italiano' }, 'it'), null)
  assert.ok(signRead({ ...data, lingua: 'Italiano' }, 'en'))
})

test('a thousand is a thousand, a rounded result is still the result, and one in words is not told either', () => {
  assert.equal(checkResult([1200], '1.200'), 'right')
  assert.equal(checkResult([1200], '1.200,00 €'), 'right')
  assert.equal(checkResult([1200], '1200'), 'right')
  assert.equal(checkResult([1.2], '1,2'), 'right')
  assert.equal(checkResult([1200], '1.201'), 'wrong')
  assert.ok(tellsResult('Ottieni 1.200 euro.', [1200], 'Tre rate da 400 euro'))
  assert.ok(tellsResult('Vedrai che x ≈ 3,33', [10 / 3], '3x = 10'))
  const sum = exercise({ testo: 'Tre rate da 400', tipo: 'conto', espressione: '3 * 400', risultato: '1.200 €' })
  assert.deepEqual([exerciseRead(sum, START)?.values, exerciseRead(sum, START)?.sure], [[1200], true])
  const shape = { tipo: 'altro', espressione: '', risultato: 'isoscele', indizi: ['Guarda i lati.', 'È isoscele.'] }
  assert.deepEqual(exerciseRead(exercise(shape), START)?.hints, ['Guarda i lati.'])
})

test('something that only looks like what is in the fridge is missing', () => {
  const missing = (visti: string[], ingredienti: string[]) =>
    fridgeRead({ visti, ricette: [recipe('X', ingredienti)] }, 'it')!.recipes[0].missing
  assert.deepEqual(missing(['latte'], ['100 g di latte condensato', '200 ml di latte intero']), ['latte condensato'])
  assert.deepEqual(missing(['salsa di soia'], ['salsa piccante', '2 cucchiai di salsa di soia']), ['salsa piccante'])
  assert.deepEqual(missing(['uova'], ['olio di sesamo', 'olio extravergine d’oliva', 'sale e pepe q.b.']), [
    'olio di sesamo'
  ])
  assert.deepEqual(missing(['pomodori', 'tonno'], ['3 pomodori a cubetti', '1 scatola di tonno', 'Acqua q.b.']), [])
})
