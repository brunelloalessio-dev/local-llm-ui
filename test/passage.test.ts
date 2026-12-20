import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanPassage, locatePassage, replaceSpan, shownText } from '../src/shared/passage'

/** @returns the Markdown under the span found, or null */
const found = (markdown: string, selected: string) => {
  const span = locatePassage(markdown, selected)
  return span ? markdown.slice(span.start, span.end) : null
}

test('a passage is found across bold, code and a link, and widened to whole marks', () => {
  const answer = 'Un **faro** ha una `lampada` al [centro](https://esempio.it) di una lente.'
  assert.equal(
    found(answer, 'faro ha una lampada al centro'),
    '**faro** ha una `lampada` al [centro](https://esempio.it)'
  )
})

test('a bold or a link cut in half by the selection is taken whole', () => {
  assert.equal(found('Ha una **lente grande** qui.', 'una lente'), 'una **lente grande**')
  assert.equal(
    found('Vedi [il sito del faro](https://f.it) oggi.', 'faro oggi'),
    '[il sito del faro](https://f.it) oggi'
  )
})

test('a selection across two list items skips the bullets and the line break', () => {
  const answer = 'Così:\n\n- La lente concentra la luce.\n- La rotazione dà il ritmo.'
  assert.equal(found(answer, 'la luce.\nLa rotazione'), 'la luce.\n- La rotazione')
})

test('headings, quotes, numbered items and escapes are matched as the screen shows them', () => {
  assert.equal(found('## Il faro\n\n> 1. Prima \\*nota\\*', 'Il faro Prima *nota*'), 'Il faro\n\n> 1. Prima \\*nota\\*')
})

test('a passage that is missing, empty or there twice is not found', () => {
  assert.equal(locatePassage('La luce e la luce.', 'luce'), null)
  assert.equal(locatePassage('Un faro.', 'una nave'), null)
  assert.equal(locatePassage('Un faro.', '  '), null)
})

test('the new passage takes the place of the old one and nothing else moves', () => {
  const answer = 'Un **faro** ha una lente.'
  const span = locatePassage(answer, 'ha una lente')!
  assert.equal(replaceSpan(answer, span, 'concentra la luce'), 'Un **faro** concentra la luce.')
})

test('quotes and a label around the new passage are dropped, and an answer too long is refused', () => {
  assert.equal(cleanPassage('«Il faro guida le navi.»'), 'Il faro guida le navi.')
  assert.equal(cleanPassage('Pezzo nuovo: “Il faro guida.”'), 'Il faro guida.')
  assert.equal(cleanPassage(42), '')
  assert.equal(cleanPassage('x'.repeat(5000)), '')
})

test('the text shown on screen drops the marks', () => {
  assert.equal(shownText('**Il faro** guida le [navi](https://n.it).\n\n- Di notte'), 'Il faro guida le navi. Di notte')
})
