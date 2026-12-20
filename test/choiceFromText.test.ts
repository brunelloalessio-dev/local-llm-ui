// A question with a list at the end of the text becomes buttons; anything less clear stays as it is.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { choiceFromText } from '../src/shared/choiceFromText'

test('a question and two to four short items at the end become a card', () => {
  const out = choiceFromText('Posso aiutarti.\n\nIn che unità vuoi la risposta?\n\n- Celsius\n- **Fahrenheit**.\n')
  assert.deepEqual(out, {
    choice: { question: 'In che unità vuoi la risposta?', options: ['Celsius', 'Fahrenheit'] },
    rest: 'Posso aiutarti.'
  })
  assert.equal(choiceFromText('Quale?\n1. A\n2) B\n3. C')?.choice.options.length, 3)
})

test('a list in the middle, without a question, too long or too short stays text', () => {
  assert.equal(choiceFromText('Ecco:\n- uno\n- due'), null)
  assert.equal(choiceFromText('Quale?\n- solo uno'), null)
  assert.equal(choiceFromText('Quale?\n- a\n- b\n- c\n- d\n- e'), null)
  assert.equal(choiceFromText('Quale?\n- a\n- b\n\nGrazie.'), null)
  assert.equal(choiceFromText('Quale?\n- a\n- A'), null)
  assert.equal(choiceFromText('Quale?\n- una scelta con troppe parole una dopo l’altra senza fine'), null)
})
