// Formulas in answers (`shared/mathText.ts`): what the model writes becomes what remark-math reads.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hasMath, mathText } from '../src/shared/mathText'

test('the brackets many models use become dollars', () => {
  assert.equal(mathText('Vale \\(x^2\\) qui'), 'Vale $x^2$ qui')
  assert.equal(mathText('Formula:\n\\[\\frac{a}{b}\\]\nfine'), 'Formula:\n$$\n\\frac{a}{b}\n$$\nfine')
})

test('a dollar of money stays text', () => {
  assert.equal(mathText('Costa 5$ o 7 $, cioè $10 in tutto.'), 'Costa 5\\$ o 7 \\$, cioè \\$10 in tutto.')
  assert.equal(mathText('Da $1.200,50 a $3.000.'), 'Da \\$1.200,50 a \\$3.000.')
})

test('a formula that starts with a number is still a formula', () => {
  assert.equal(mathText('Risolvi $2x + 3 = 7$ e $$x = 2$$'), 'Risolvi $2x + 3 = 7$ e $$x = 2$$')
})

test('code keeps its dollars and brackets as written', () => {
  const code = 'Prova:\n```bash\necho $5 \\(x\\)\n```\ne `cost=$5`'
  assert.equal(mathText(code), code)
})

test('only a text with a formula needs the formula renderer', () => {
  assert.equal(hasMath('Costa 5$ in tutto'), false)
  assert.equal(hasMath('Vale $x^2$'), true)
  assert.equal(hasMath('Vale \\(x\\)'), true)
  assert.equal(hasMath('Nessuna formula'), false)
})

test('code fenced with tildes keeps its dollars too', () => {
  const code = '~~~bash\necho $5\n~~~'
  assert.equal(mathText(code), code)
})
