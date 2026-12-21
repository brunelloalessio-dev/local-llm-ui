// The charges that come back in a bank statement: the program finds them, the card shows them, on both screens.
import { devices, webkit } from '@playwright/test'
import { TWO_COLUMNS } from '../test/statements'
import { expect, skipNews, test } from './app'

test('a statement gives the charges that come back, to open as a sheet and to keep', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles({ name: 'estratto.csv', mimeType: 'text/csv', buffer: Buffer.from(TWO_COLUMNS) })
  ollama.replies.push({ tool: 'somma_colonne', args: { operazione: 'ricorrenti' } }, 'La luce è aumentata.')
  await window.getByRole('button', { name: 'Spese che tornano', exact: true }).click()
  await expect(window.getByText('La luce è aumentata.')).toBeVisible()
  // The model got the figures of the program.
  expect(ollama.contexts.at(-1)).toContain('Palestra Corpo Libero: ogni mese, in media 39,00 euro')

  const card = window.getByRole('region', { name: 'Spese che tornano' })
  await expect(card.getByText('1.206,78 € all’anno')).toBeVisible()
  const bill = card.getByRole('listitem').filter({ hasText: 'Energia Chiara' })
  await expect(bill).toContainText('ogni 2 mesi')
  await expect(bill).toContainText('da 108,10 a 139,90 €')
  await expect(card.getByRole('listitem')).toHaveCount(2)
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/recurring.png` })
  await card.getByRole('button', { name: 'Tieni' }).click()
  await expect(card.getByRole('button', { name: 'Tenuta' })).toBeVisible()

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const there = phone.getByRole('region', { name: 'Spese che tornano' })
    await expect(there.getByText('1.206,78 € all’anno')).toBeVisible()
    await there.scrollIntoViewIfNeeded()
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/recurring-phone.png` })
  } finally {
    await browser.close()
  }

  await card.getByRole('button', { name: 'Apri nel foglio' }).click()
  await expect(window.getByRole('gridcell', { name: '738,78' })).toBeVisible()
})
