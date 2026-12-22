// The menu of the week: read from what the model writes, and its shopping added up by Fioca.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { menuNote, parseMenu, shoppingOf } from '../src/shared/weekMenu'

const MENU = {
  persone: 3,
  giorni: [
    {
      giorno: 'Lunedì',
      piatti: [
        { piatto: 'Pasta e ceci', ingredienti: ['240 g di pasta', '300 g di ceci', '1 cipolla', 'Olio q.b.'] },
        { piatto: 'Frittata', ingredienti: ['6 uova', '2 zucchine', 'sale q.b.'] }
      ]
    },
    {
      giorno: 'martedi',
      piatti: [
        {
          piatto: 'Pasta al pomodoro',
          ingredienti: ['0,3 kg di pasta', '1 kg di pomodori', '2 cipolle', '2 cucchiai di olio']
        }
      ]
    }
  ]
}
const read = (value: unknown) => parseMenu(JSON.stringify(value))

test('a menu is read by day, and a day may be written in any way', () => {
  const menu = read(MENU)
  assert.equal(menu?.people, 3)
  assert.deepEqual(
    menu?.days.map(({ day, dishes }) => [day, dishes.map(({ name }) => name)]),
    [
      [0, ['Pasta e ceci', 'Frittata']],
      [1, ['Pasta al pomodoro']]
    ]
  )
  // Lunch and dinner in fields of their own, and dishes that are only a name.
  const other = read({
    persone: '2 persone',
    giorni: [{ giorno: 'dom', pranzo: 'Lasagne', cena: { piatto: 'Zuppa', ingredienti: ['1 porro'] } }]
  })
  assert.deepEqual(other?.days, [
    {
      day: 6,
      dishes: [
        { name: 'Lasagne', ingredients: [] },
        { name: 'Zuppa', ingredients: ['1 porro'] }
      ]
    }
  ])
  // Without names the days follow one another.
  assert.deepEqual(
    read({ giorni: [{ piatti: ['A'] }, { piatti: ['B'] }] })?.days.map(({ day }) => day),
    [0, 1]
  )
  for (const bad of [[], {}, { giorni: [] }, { giorni: [{ giorno: 'lunedì', piatti: [] }] }])
    assert.equal(read(bad), null)
})

test('the same ingredient is one line, with its amounts added up', () => {
  const days = read(MENU)!.days
  assert.deepEqual(shoppingOf(days, 1, 'it'), [
    'pasta, 540 g',
    'ceci, 300 g',
    'cipolla, 3',
    'Olio, 2 cucchiai',
    'uova, 6',
    'zucchine, 2',
    'sale, q.b.',
    'pomodori, 1 kg'
  ])
  assert.ok(shoppingOf(days, 2, 'it').includes('pasta, 1,1 kg'))
  assert.ok(shoppingOf(days, 1 / 3, 'it').includes('pasta, 180 g'))
})

test('a dish without its name is not cooked, so its ingredients are not bought', () => {
  const [monday] = read(MENU)!.days
  const without = { ...monday, dishes: [monday.dishes[0], { ...monday.dishes[1], name: ' ' }] }
  assert.ok(!shoppingOf([without], 1, 'it').some((line) => /uova|zucchine/.test(line)))
})

test('two measures of the same thing stay side by side', () => {
  const days = [
    { day: 0, dishes: [{ name: 'x', ingredients: ['200 g di pomodori', '3 pomodori', '100 g di Pomodori'] }] }
  ]
  assert.deepEqual(shoppingOf(days, 1, 'it'), ['pomodori, 300 g + 3'])
})

test('the model is told how to write it only when a menu for some days is asked', () => {
  assert.match(menuNote('Fammi il menu della settimana per 3'), /«menu»/)
  assert.match(menuNote('Plan a weekly menu for two'), /«menu»/)
  assert.match(menuNote('Mi fai un menù per 5 giorni?'), /«menu»/)
  for (const other of ['Che menu c’è in alto?', 'Che tempo fa questa settimana?', '']) assert.equal(menuNote(other), '')
})

test('measures of a kitchen add up, with their plural, and pounds of things keep apart', () => {
  const of = (...ingredients: string[]) => shoppingOf([{ day: 0, dishes: [{ name: 'x', ingredients }] }], 1, 'it')
  assert.deepEqual(of('1 cucchiaio di olio', '2 cucchiai di olio'), ['olio, 3 cucchiai'])
  assert.deepEqual(of('1 spicchio di aglio', '1 spicchio di aglio'), ['aglio, 2 spicchi'])
  assert.deepEqual(of('1 pizzico di sale'), ['sale, 1 pizzico'])
  assert.deepEqual(of('200 g di pesce', '3 pesche'), ['pesce, 200 g', 'pesche, 3'])
  assert.deepEqual(of('2 etti di prosciutto', '100 g di prosciutto', '1 chilo di pane'), [
    'prosciutto, 300 g',
    'pane, 1 kg'
  ])
  assert.deepEqual(
    shoppingOf([{ day: 0, dishes: [{ name: 'x', ingredients: ['2 tomatoes', '1 tomato'] }] }], 1, 'en'),
    ['tomatoes, 3']
  )
  // Two amounts in a line: both are made for more people.
  assert.match(
    shoppingOf([{ day: 0, dishes: [{ name: 'x', ingredients: ['2 uova e 1 tuorlo'] }] }], 2, 'it')[0],
    /^4 uova e 2 tuorl/
  )
})
