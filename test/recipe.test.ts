// The «ricetta» block: servings, amounts and times are read and counted by Fioca (`shared/recipe.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ingredientFor, parseRecipe, stepTimes } from '../src/shared/recipe'

const amount = (text: string, times: number, language = 'it') => {
  const { amount: quantity, name } = ingredientFor(text, times, language)
  return `${quantity}|${name}`
}

test('a recipe is read from what the model wrote', () => {
  assert.deepEqual(
    parseRecipe('{"titolo":"Risotto","persone":4,"ingredienti":["320 g di riso",7,""],"passi":["Tosta il riso"]}'),
    { title: 'Risotto', people: 4, ingredients: ['320 g di riso'], steps: ['Tosta il riso'] }
  )
  assert.equal(parseRecipe('{"titolo":"x","persone":"6 persone","ingredienti":["a"],"passi":[]}')?.people, 6)
  // Not said: nothing is made up.
  assert.equal(parseRecipe('{"titolo":"x","ingredienti":["a"]}')?.people, null)
  assert.equal(parseRecipe('{"titolo":"x","ingredienti":[]}'), null)
  assert.equal(parseRecipe('no'), null)
})

test('as written nothing changes; for more people the amount grows and stays easy to weigh', () => {
  assert.equal(amount('320 g di riso Carnaroli', 1), '320 g|riso Carnaroli')
  assert.equal(amount('320 g di riso Carnaroli', 1.5), '480 g|riso Carnaroli')
  assert.equal(amount('320 g di riso', 1.25), '400 g|riso')
  assert.equal(amount('125 g di burro', 0.75), '95 g|burro')
  assert.equal(amount('7 g di lievito', 0.5), '3,5 g|lievito')
  assert.equal(amount('1,2 l di brodo', 1.5), '1,8 l|brodo')
  assert.equal(amount('1.2 l of broth', 1.5, 'en'), '1.8 l|broth')
  assert.equal(amount('1.200 g di patate', 0.5), '600 g|patate')
})

test('eggs, spoons and pinches come in halves and quarters', () => {
  assert.equal(amount('2 uova', 1.5), '3|uova')
  assert.equal(amount('1 cipolla', 0.5), '½|cipolla')
  assert.equal(amount('1/2 limone', 3), '1 ½|limone')
  assert.equal(amount('1 e 1/2 cucchiai di olio', 2), '3 cucchiai|olio')
  assert.equal(amount('½ bicchiere di vino', 0.5), '¼ bicchiere|vino')
  assert.equal(amount('2-3 spicchi d’aglio', 2), '4-6 spicchi|aglio')
  assert.equal(amount('3 uova', 0.25), '¾|uova')
  // Never nothing: a very small part is still a quarter.
  assert.equal(amount('1 uovo', 0.1), '¼|uovo')
})

test('the amount is found after the name too, and what is not one is left alone', () => {
  assert.equal(amount('Riso: 320 g', 2), '640 g|Riso')
  assert.equal(amount('Farina 00 300 g', 2), '600 g|Farina 00')
  assert.equal(amount('300 g di farina 00', 2), '600 g|farina 00')
  assert.equal(amount('200 ml di latte al 3,5%', 2), '400 ml|latte al 3,5%')
  // The tin keeps its size, there are only more of them.
  assert.equal(amount('1 lattina (400 g) di pomodori', 2), '2 lattina|(400 g) di pomodori')
  assert.equal(amount('Sale q.b.', 3), 'q.b.|Sale')
  assert.equal(amount('q.b. di pepe', 3), 'q.b.|pepe')
  assert.equal(amount('Prezzemolo', 3), '|Prezzemolo')
})

test('the times of a step become timers', () => {
  assert.deepEqual(stepTimes('Rosola 10 minuti, poi cuoci 18-20 min.'), [10, 18])
  assert.deepEqual(stepTimes('Lascia riposare un’ora'), [60])
  assert.deepEqual(stepTimes('Cuoci per 1 ora e 30 minuti'), [90])
  assert.deepEqual(stepTimes('Cuoci 1 ora e mezza, poi mezz’ora coperto'), [90, 30])
  assert.deepEqual(stepTimes('Bake for 2 hours, rest 5 minutes'), [120, 5])
  assert.deepEqual(stepTimes('Forno a 180 gradi, 2 uova, 30 secondi'), [])
  assert.deepEqual(stepTimes('Aspetta 10 minuti e altri 10 minuti'), [10])
})

test('a line with more than one amount scales them all, and the size of a piece stays', () => {
  assert.equal(amount('4 filetti di branzino da 150 g', 2), '8|filetti di branzino da 150 g')
  assert.equal(amount('2 mozzarelle da 125 g', 1.5), '3|mozzarelle da 125 g')
  assert.equal(amount('1 bustina di lievito da 16 g', 2), '2 bustina|lievito da 16 g')
  assert.equal(amount('4 tuorli e 1 uovo intero', 2), '|8 tuorli e 2 uovo intero')
  assert.equal(amount('4 tuorli e 1 uovo intero', 1), '|4 tuorli e 1 uovo intero')
  assert.equal(amount('200 g di farina + 20 g per la spianatoia', 1.5), '|300 g di farina + 30 g per la spianatoia')
  assert.equal(amount('320 g di farina (più q.b. per la spianatoia)', 2), '640 g|farina (più q.b. per la spianatoia)')
  assert.equal(amount('Mascarpone (250 g)', 2), '500 g|Mascarpone')
})

test('amounts in words, and numbers that are names', () => {
  assert.equal(amount('Mezza cipolla', 2), '1|cipolla')
  assert.equal(amount('un uovo', 3), '3|uovo')
  assert.equal(amount('due spicchi d’aglio', 2), '4 spicchi|aglio')
  assert.equal(amount('1 litro e mezzo di latte', 2), '3 litro|latte')
  assert.equal(amount('500 g di farina 0', 2), '1000 g|farina 0')
  assert.equal(amount('Farina tipo 1 300 g', 2), '600 g|Farina tipo 1')
  assert.equal(amount('Uno scalogno', 1), '1|scalogno')
  assert.equal(amount('Unghia di zenzero', 2), '|Unghia di zenzero')
})

test('hours are read in their spans and halves too', () => {
  assert.deepEqual(stepTimes('Riposa 1-2 ore'), [60])
  assert.deepEqual(stepTimes('In frigo mezza ora'), [30])
  assert.deepEqual(stepTimes('Forno per mezzora'), [30])
})

test('a step can carry its minutes apart, and says them once', () => {
  const read = parseRecipe(
    JSON.stringify({
      ingredienti: ['400 g di spaghetti'],
      passi: [
        { testo: 'Sbatti le uova', minuti: 2 },
        { testo: 'Rosola il guanciale', minuti: 8 },
        { testo: 'Lessa la pasta 10 minuti.', minuti: 10 },
        { testo: 'Lascia riposare.', minuti: '5' },
        { testo: '', minuti: 3 },
        'Servi'
      ]
    })
  )
  assert.deepEqual(read?.steps, [
    'Sbatti le uova',
    'Rosola il guanciale (8 min)',
    'Lessa la pasta 10 minuti.',
    'Lascia riposare (5 min).',
    'Servi'
  ])
  assert.deepEqual(read?.steps.map(stepTimes), [[], [8], [10], [5], []])
})
