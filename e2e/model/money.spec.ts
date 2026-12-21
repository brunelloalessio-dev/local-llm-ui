// Money with the real model: the charges that come back in a statement, and quotes side by side. The program counts,
// the model explains.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { QUOTES } from '../../test/quoteFiles'
import { ENGLISH, SIGNED, TWO_COLUMNS } from '../../test/statements'
import { expect, test } from '../app'
import { ask, attach, newChat, realSettings, writePdf } from './real'

test.use({ extra: { settings: realSettings() } })

for (const { name, text, question, says } of [
  {
    name: 'estratto.csv',
    text: TWO_COLUMNS,
    question: 'Quali spese tornano ogni mese?',
    says: /Energia|luce|palestra/i
  },
  // What Fioca reads of an Excel file, as text.
  {
    name: 'movimenti.csv',
    text: SIGNED,
    question: 'Che abbonamenti ho, e quanto mi costano?',
    says: /12,99|155,88|567,88/
  },
  { name: 'statement.csv', text: ENGLISH, question: 'Ci sono abbonamenti in questo estratto conto?', says: /Cloud/i }
])
  test(`the charges that come back in ${name}`, async ({ fioca }) => {
    const { window } = fioca
    await newChat(window)
    await attach(window, 'Documento', [{ name, mimeType: 'text/csv', buffer: Buffer.from(text) }])
    await expect(window.getByText(name)).toBeVisible()
    const answer = await ask(window, question)
    await expect(window.getByRole('region', { name: 'Spese che tornano' })).toBeVisible()
    expect(answer.content).toMatch(says)
  })

test('three quotes are put side by side, with the prices they really have', async ({ fioca }) => {
  const { window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-model-'))
  const paths = QUOTES.map(({ name }) => join(folder, name))
  for (const [index, { pages }] of QUOTES.entries()) await writePdf(paths[index], pages)
  await newChat(window)
  await attach(window, 'Documento', paths)
  await expect(window.getByText('preventivo-neri.pdf')).toBeVisible()
  await ask(window, 'Confronta questi preventivi')
  const card = window.getByRole('region', { name: 'Preventivi a confronto' })
  await expect(card).toHaveCount(1)
  // The program did the sums: they are right only if every price was read and put in its place.
  await expect(card.getByRole('row', { name: /^Totale rifatto da Fioca/ })).toContainText(
    /3\.960,00.*3\.685,00.*3\.800,00/
  )
  await expect(card.getByText(/le voci fanno 3\.685,00 €, il preventivo dice 3\.585,00 €/)).toBeVisible()
  await expect(card.getByText(/non li trovo nei documenti/)).toHaveCount(0)
})
