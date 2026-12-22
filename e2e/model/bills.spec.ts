// The bills with the real model: the program compares, the model explains without other figures of its own.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BILLS } from '../../test/billFiles'
import { expect, test } from '../app'
import { ask, attach, newChat, realSettings, writePdf } from './real'

test.use({ extra: { settings: realSettings() } })

test('bills laid out in two ways are compared, and the model says it is the price', async ({ fioca }) => {
  const { window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-model-'))
  const paths = BILLS.map(({ name }) => join(folder, name))
  for (const [index, { pages }] of BILLS.entries()) await writePdf(paths[index], pages)
  await newChat(window)
  await attach(window, 'Documento', paths)
  await expect(window.getByText('gas_inverno.pdf')).toBeVisible()
  const answer = await ask(window, 'Perché la luce mi costa di più?')
  const card = window.getByRole('region', { name: 'Bollette a confronto' })
  await expect(card.getByRole('listitem')).toHaveCount(4)
  await expect(card.getByText('È salito soprattutto il prezzo')).toBeVisible()
  // Read from real PDFs, with nothing missing but the fixed part of the gas.
  await expect(card.getByText(/non trovat/)).toHaveCount(1)
  expect(answer.content).toMatch(/prezzo/i)
  expect(answer.content).not.toMatch(/\|.*\|/)
})
