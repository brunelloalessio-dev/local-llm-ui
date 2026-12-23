// «Print» on a recipe, a list and an answer: a page for paper, white and without buttons. The system dialog never opens.
import { devices, webkit, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'

const RECIPE = {
  titolo: 'Risotto alla zucca',
  persone: 4,
  ingredienti: ['320 g di riso', '600 g di zucca'],
  passi: ['Rosola la zucca 10 minuti']
}

/** Puts a counter in the place of the print dialog. */
const noDialog = (page: Page) =>
  page.evaluate(() => {
    ;(window as any).printed = 0
    window.print = () => void ((window as any).printed += 1)
  })
const printed = (page: Page) => page.evaluate(() => (window as any).printed)

test('a recipe and a list go on paper, and the list is used again', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await noDialog(window)
  ollama.replies.push(`Eccola.\n\n\`\`\`ricetta\n${JSON.stringify(RECIPE)}\n\`\`\``)
  await window.locator('#messaggio').fill('Un risotto?')
  await window.getByRole('button', { name: 'Invia' }).click()
  const card = window.getByRole('region', { name: 'Risotto alla zucca' })
  await card.getByRole('button', { name: 'Più persone' }).click()
  await card.getByRole('button', { name: 'Stampa' }).click()
  expect(await printed(window)).toBe(1)
  // On screen it is not seen; on paper it is the only thing.
  const paper = window.locator('.paper-page')
  await expect(paper).toBeHidden()
  await window.emulateMedia({ media: 'print' })
  await expect(paper).toBeVisible()
  await expect(paper).toContainText('5 persone')
  await expect(paper).toContainText('riso, 400 g')
  await expect(card).toBeHidden()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/print.png` })
  await window.emulateMedia({ media: 'screen' })
  await window.evaluate(() => globalThis.dispatchEvent(new Event('afterprint')))
  await expect(paper).toHaveCount(0)

  await card.getByRole('button', { name: 'Metti in lista' }).click()
  await window.getByRole('button', { name: 'Liste' }).click()
  const sheet = window.getByRole('dialog')
  await sheet.getByRole('checkbox', { name: /zucca/ }).click()
  await expect(sheet.getByRole('checkbox', { name: /zucca/ })).toBeChecked()
  await sheet.getByRole('button', { name: 'Stampa' }).click()
  // Only what is still to buy.
  await expect(paper).toContainText('riso')
  await expect(paper).not.toContainText('zucca')

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await noDialog(phone)
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    await phone.getByRole('button', { name: 'Liste' }).tap()
    const there = phone.getByRole('dialog')
    await there.getByRole('button', { name: 'Rimetti tutto da fare' }).tap()
    await expect(there.getByRole('checkbox', { name: /zucca/ })).not.toBeChecked()
    await there.getByRole('button', { name: 'Stampa' }).tap()
    expect(await printed(phone)).toBe(1)
    await expect(phone.locator('.paper-page')).toContainText('zucca')
  } finally {
    await browser.close()
  }
  await expect(sheet.getByRole('checkbox', { name: /zucca/ })).not.toBeChecked()
})

test('an answer goes on paper from its menu', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await noDialog(window)
  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByText('Condividi ed esporta').click()
  await window.getByText('Stampa la risposta').click()
  expect(await printed(window)).toBe(1)
  await expect(window.locator('.paper-page')).toContainText('Una lente raccoglie la luce')
})
