// The bills of light and gas side by side: read from the project by the program, with every figure on its page.
import { devices, webkit } from '@playwright/test'
import { BILLS, billText } from '../test/billFiles'
import { expect, skipNews, test } from './app'

test.use({ extra: { projectDocuments: BILLS.map(({ name, pages }) => ({ name, text: billText(pages) })) } })

test('the bills of the project are compared, and each figure opens its page', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  ollama.replies.push('È salito il prezzo, non quanto consumi.')
  await window.locator('#messaggio').fill('Confronta le bollette')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('È salito il prezzo, non quanto consumi.')).toBeVisible()
  // The model got the figures already worked out, as a reading of the documents.
  expect(ollama.contexts.at(-1)).toContain('è salito soprattutto il prezzo')

  const card = window.getByRole('region', { name: 'Bollette a confronto' })
  await expect(card.getByText('È salito soprattutto il prezzo')).toBeVisible()
  await expect(card.getByText('0,33 € al giorno in più rispetto alla bolletta prima.')).toBeVisible()
  await expect(card.getByText('Con conguaglio: fuori dal confronto')).toHaveCount(1)
  // Six months are not a year: no estimate, and it says what is missing.
  await expect(card.getByText('Prossimi 12 mesi')).toHaveCount(2)
  await expect(card.getByText('Servono altri 6 mesi di bollette')).toBeVisible()
  const rows = card.getByRole('listitem')
  await expect(rows).toHaveCount(4)
  await expect(rows.nth(3)).toContainText('quota fissa non trovata')
  await card.scrollIntoViewIfNeeded()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/bills.png` })

  await rows.first().getByRole('button', { name: '300 kWh: apri luce-gennaio.pdf' }).click()
  const viewer = window.getByRole('dialog', { name: 'luce-gennaio.pdf' })
  await expect(viewer.getByText(/Consumo fatturato: 300 kWh/)).toBeInViewport()
  await window.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
  await card.getByRole('button', { name: 'Tieni' }).click()
  await expect(card.getByRole('button', { name: 'Tenuta' })).toBeVisible()

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const there = phone.getByRole('region', { name: 'Bollette a confronto' })
    await expect(there.getByText('È salito soprattutto il prezzo')).toBeVisible()
    // The texts of the project stay in the window: here the figures are not buttons.
    await expect(there.getByRole('button', { name: /apri luce/ })).toHaveCount(0)
    await there.scrollIntoViewIfNeeded()
    if (process.env.SHOT) await there.screenshot({ path: `${process.env.SHOT}/bills-phone.png` })
  } finally {
    await browser.close()
  }
  // The letter is written by Fioca from the figures of the card, with no question to the model.
  const asked = ollama.questions.length
  await window.getByRole('button', { name: 'Scrivi al fornitore (luce)' }).click()
  const letter = window.getByRole('region', { name: 'Lettera', exact: true })
  await expect(letter.getByRole('textbox', { name: 'Testo' })).toHaveValue(
    /La bolletta del periodo dal .* è di \d+,\d\d €/
  )
  await expect(letter.getByRole('textbox', { name: 'Destinatario' })).toHaveValue('Energia Chiara')
  expect(ollama.questions).toHaveLength(asked)
  if (process.env.SHOT) await letter.screenshot({ path: `${process.env.SHOT}/bill-letter.png` })

  await card.getByRole('button', { name: 'Apri nel foglio' }).click()
  await expect(window.getByRole('gridcell', { name: '121,70' })).toBeVisible()
})

test('with Web on the documents are not read for it, and no card is drawn', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: /^(Ricerca web|Web)$/ }).click()
  ollama.replies.push('Non lo so.')
  await window.locator('#messaggio').fill('Confronta le bollette')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('Non lo so.')).toBeVisible()
  await expect(window.getByRole('region', { name: 'Bollette a confronto' })).toHaveCount(0)
  expect(ollama.contexts.join('\n')).not.toContain('98,00')
})
