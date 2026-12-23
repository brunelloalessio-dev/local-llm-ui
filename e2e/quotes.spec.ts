// Three quotes side by side: the card does the sums again, and says what does not add up and what is missing.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { devices, webkit } from '@playwright/test'
import { QUOTES, QUOTES_BLOCK } from '../test/quoteFiles'
import { expect, skipNews, test } from './app'
import { writePdf } from './model/real'

test('three quotes become a table with the totals done again', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-quotes-'))
  const paths = QUOTES.map(({ name }) => join(folder, name))
  for (const [index, { pages }] of QUOTES.entries()) await writePdf(paths[index], pages)
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles(paths)
  // One price the quotes do not have: the card says so.
  const block = structuredClone(QUOTES_BLOCK)
  block.voci[3].importi[2] = 985
  ollama.replies.push(`Ecco.\n\n\`\`\`preventivi\n${JSON.stringify(block)}\n\`\`\`\n\nChiedi a Verdi lo smaltimento.`)
  await window.getByRole('button', { name: 'Confronta i preventivi' }).click()
  const card = window.getByRole('region', { name: 'Preventivi a confronto' })
  await expect(card.getByText('Verdi: le voci fanno 3.685,00 €, il preventivo dice 3.585,00 €.')).toBeVisible()
  await expect(card.getByText('In Verdi non c’è: Smaltimento, Box doccia.')).toBeVisible()
  await expect(card.getByText(/^Neri: non dice se l’IVA è compresa/)).toBeVisible()
  await expect(card.getByText(/non li trovo nei documenti \(985,00 €\)/)).toBeVisible()
  await expect(card.getByRole('row', { name: /^Totale rifatto da Fioca/ })).toContainText('3.960,00')
  // The model was told how to write them, and the person does not see it.
  expect(ollama.contexts.at(-1)).toContain('blocco di codice di tipo «preventivi»')
  await expect(window.getByText('Nota di Fioca')).toHaveCount(0)
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/quotes.png` })

  await window.getByRole('button', { name: 'Scrivi a Verdi' }).click()
  const letter = window.getByRole('region', { name: 'Lettera', exact: true })
  await expect(letter.getByRole('textbox', { name: 'Testo' })).toHaveValue(/non trovo: Smaltimento, Box doccia/)
  await expect(letter.getByRole('textbox', { name: 'Destinatario' })).toHaveValue('Verdi')
  if (process.env.SHOT) await letter.screenshot({ path: `${process.env.SHOT}/quote-letter.png` })

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const there = phone.getByRole('region', { name: 'Preventivi a confronto' })
    await expect(there.getByRole('table')).toBeVisible()
    await there.scrollIntoViewIfNeeded()
    if (process.env.SHOT) await there.screenshot({ path: `${process.env.SHOT}/quotes-phone.png` })
  } finally {
    await browser.close()
  }
  await card.getByRole('button', { name: 'Apri nel foglio' }).click()
  await expect(window.getByRole('gridcell', { name: '3.685,00' })).toBeVisible()
})
