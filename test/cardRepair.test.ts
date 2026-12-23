// A card whose data has the wrong shape is found and replaced (`shared/cardRepair.ts`).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { brokenCard, CARD_SHAPES, mendedCard } from '../src/shared/cardRepair'

const fence = (kind: string, data: string) => `\`\`\`${kind}\n${data}\n\`\`\``
const recipe = JSON.stringify({ titolo: 'Pesto', persone: 4, ingredienti: ['basilico'], passi: ['Frulla.'] })

test('a block Fioca cannot read is found, a good one and code are left alone', () => {
  const broken = brokenCard(`Ecco.\n${fence('ricetta', '{"titolo": "Pesto", "ingr": ["basilico"]')}\nBuon appetito.`)
  assert.equal(broken?.kind, 'ricetta')
  assert.equal(broken?.code, '{"titolo": "Pesto", "ingr": ["basilico"]')
  assert.equal(brokenCard(fence('ricetta', recipe)), null)
  assert.equal(brokenCard(fence('python', 'print(1)')), null)
  assert.equal(brokenCard(fence('json', '{"a": 1}')), null)
  assert.equal(brokenCard('Nessun blocco.'), null)
})

test('the new data takes the place of the broken block, only when it can be read', () => {
  const content = `Ecco.\n${fence('ricetta', 'per 4: basilico, pinoli')}\nBuon appetito.`
  const broken = brokenCard(content)!
  assert.equal(mendedCard(broken, recipe), `Ecco.\n${fence('ricetta', recipe)}\nBuon appetito.`)
  assert.equal(
    mendedCard(broken, `\`\`\`json\n${recipe}\n\`\`\``),
    `Ecco.\n${fence('ricetta', recipe)}\nBuon appetito.`
  )
  assert.equal(mendedCard(broken, ''), null)
  assert.equal(mendedCard(broken, '{"titolo": "Pesto"}'), null)
})

test('a dollar in the new data is not read as a pattern', () => {
  const data = JSON.stringify({ titolo: "$& $' $1", ingredienti: ['uova'] })
  assert.equal(mendedCard(brokenCard(fence('ricetta', 'uova $1'))!, data), fence('ricetta', data))
})

/** The smallest answer a schema allows: every field, one element in each list. */
function sample(schema: Record<string, unknown>): unknown {
  if (Array.isArray(schema.enum)) return schema.enum[0]
  if (schema.type === 'array') {
    const count = Number(schema.minItems ?? 1)
    return Array.from({ length: count }, () => sample(schema.items as Record<string, unknown>))
  }
  if (schema.type === 'object')
    return Object.fromEntries(
      Object.entries(schema.properties as Record<string, Record<string, unknown>>).map(([name, field]) => [
        name,
        sample(field)
      ])
    )
  return schema.type === 'string' ? 'a@b.it' : 4
}

test('what each schema asks for is what its card reads', () => {
  for (const [kind, { schema, reads }] of Object.entries(CARD_SHAPES))
    assert.ok(reads(JSON.stringify(sample(schema))), kind)
})

test('data with a number or an address that was not there is refused', () => {
  const broken = brokenCard(fence('spese', 'pane 2,50 - tel 333 1234567 - a@b.it'))!
  const rows = (importo: number, voce = 'pane') => JSON.stringify({ righe: [{ voce, importo }] })
  assert.ok(mendedCard(broken, rows(2.5)))
  assert.ok(mendedCard(broken, rows(2.5, 'pane 3331234567 a@b.it')))
  assert.equal(mendedCard(broken, rows(3.5)), null)
  assert.equal(mendedCard(broken, rows(2.5, 'x@y.it')), null)
})

test('an example of a card inside a longer fence is not a card', () => {
  assert.equal(brokenCard('````markdown\n```ricetta\nuova\n```\n````'), null)
})

test('numbers side by side in a list, and an address after a new line, are not taken for new ones', () => {
  const broken = brokenCard(fence('mail', 'righe 100 200\nmario@x.it'))!
  assert.ok(
    mendedCard(broken, JSON.stringify({ a: 'mario@x.it', oggetto: '', testo: 'ciao\nmario@x.it', n: [100, 200] }))
  )
})
