// «Ho comprato la lavatrice» with its receipt: corrected on a card, put in a project, found among the deadlines.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { devices, webkit, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'casa', nome: 'Casa', nota: '' }
      ]
    }
  }
})

const today = new Date()
const pad = (value: number) => String(value).padStart(2, '0')
/** A day of last month, as the till writes it and as the field holds it. */
const bought = new Date(today.getFullYear(), today.getMonth() - 1, 12)
const written = `${pad(bought.getDate())}-${pad(bought.getMonth() + 1)}-${bought.getFullYear()}`
const key = `${bought.getFullYear()}-${pad(bought.getMonth() + 1)}-${pad(bought.getDate())}`
const cardOf = (page: Page) => page.getByRole('region', { name: 'Scontrino e garanzia' })

test('a receipt is corrected, goes in the project, and its warranty is a deadline', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  // The day cannot be read: the ink is gone.
  await (
    await chooser
  ).setFiles({
    name: 'scontrino.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('ELETTRO CASA\nDOCUMENTO COMMERCIALE\nTOTALE COMPLESSIVO 499,00\nGaranzia commerciale 60 mesi')
  })
  ollama.replies.push('Bella compra: controlla la scheda qui sotto.')
  await window.locator('#messaggio').fill('Ho comprato la lavatrice')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('Bella compra')).toBeVisible()
  expect(ollama.contexts.at(-1)).toContain('La data non si legge')

  const card = cardOf(window)
  await expect(card.getByLabel('Cosa hai comprato')).toHaveValue('lavatrice')
  await expect(card.getByLabel('Importo in euro')).toHaveValue('499,00')
  await expect(card.getByText('Non leggo la data')).toBeVisible()
  await expect(card.getByRole('button', { name: 'Metti nel progetto' })).toBeDisabled()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/warranty-ask.png` })
  await card.getByLabel('Data di acquisto').fill(key)
  await card.getByLabel('Importo in euro').fill('479')
  await card.getByRole('button', { name: 'Progetto: Personale' }).click()
  await window.getByRole('menuitemradio', { name: 'Casa' }).click()
  // Nothing was written before the click.
  const documents = () => window.evaluate(async () => (globalThis as any).lume.documentiProgetti())
  expect(JSON.stringify(await documents())).not.toContain('Scontrino')
  await card.getByRole('button', { name: 'Metti nel progetto' }).click()
  await expect(card.getByText('«Scontrino lavatrice» è nel progetto Casa.')).toBeVisible()
  const text = await window.evaluate(() => (globalThis as any).lume.projectDocs.read('casa', 'Scontrino lavatrice'))
  expect(text).toContain('Garanzia di 24 mesi. Importo: 479,00 euro.')
  await card.getByRole('button', { name: 'Ricordamelo prima' }).click()
  await expect(card.getByRole('button', { name: 'Aggiungi', exact: true })).toBeVisible()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/warranty-kept.png` })

  // Asked again, the answer changes and the receipt is not offered a second time.
  ollama.replies.push('Tutto a posto.')
  await window.getByRole('button', { name: 'Rifai', exact: true }).click()
  await expect(window.getByText('Tutto a posto.')).toBeVisible()
  await expect(card.getByText('«Scontrino lavatrice» è nel progetto Casa.')).toBeVisible()
  await expect(card.getByRole('button', { name: 'Metti nel progetto' })).toHaveCount(0)

  await window.getByRole('button', { name: 'Questa settimana' }).click()
  const line = window.getByRole('region', { name: 'Dai tuoi documenti' }).getByRole('listitem')
  await expect(line).toHaveCount(1)
  await expect(line).toContainText('Scontrino lavatrice')
  await expect(line).toContainText('Fine della garanzia')
})

test('from the phone the photo of the receipt is read', async ({ fioca }) => {
  test.skip(!existsSync(resolve(__dirname, '../build/native/vision-helper')), 'needs the Vision helper of the Mac')
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await expect(phone.locator('#messaggio')).toBeEnabled()
    const picture = await phone.evaluate((day) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 1200, height: 1500 })
      const ink = canvas.getContext('2d')!
      ink.fillStyle = 'white'
      ink.fillRect(0, 0, 1200, 1500)
      ink.fillStyle = 'black'
      ink.font = '60px Helvetica'
      const lines = [
        'ELETTRO CASA SRL',
        'DOCUMENTO COMMERCIALE',
        'Frigorifero 649,90',
        'TOTALE COMPLESSIVO 649,90',
        `${day} 18:42`
      ]
      lines.forEach((line, index) => ink.fillText(line, 90, 220 + index * 130))
      return canvas.toDataURL('image/jpeg').split(',')[1]
    }, written)
    await phone.getByRole('button', { name: 'Allega' }).tap()
    const chooser = phone.waitForEvent('filechooser')
    await phone.getByRole('menuitem', { name: 'Foto', exact: true }).tap()
    await (
      await chooser
    ).setFiles({ name: 'IMG_2.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(picture, 'base64') })
    await expect(phone.getByAltText('Foto allegata')).toBeVisible()
    await phone.locator('#messaggio').fill('Ho comprato il frigorifero')
    await phone.getByRole('button', { name: 'Invia' }).tap()
    const card = cardOf(phone)
    await expect(card.getByLabel('Data di acquisto')).toHaveValue(key, { timeout: 45_000 })
    await expect(card.getByLabel('Importo in euro')).toHaveValue('649,90')
    await card.scrollIntoViewIfNeeded()
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/warranty-phone.png` })
    await card.getByRole('button', { name: 'Metti nel progetto' }).tap()
    await expect(card.getByText('«Scontrino frigorifero» è nel progetto Personale.')).toBeVisible()
    // The reminder is written by the computer: not from here.
    await expect(card.getByRole('button', { name: 'Ricordamelo prima' })).toHaveCount(0)
  } finally {
    await browser.close()
  }
})
