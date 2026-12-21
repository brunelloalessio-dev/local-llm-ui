// A letter: what the model made up is not on the card, the sender can be kept, and PDF and Word come out whole.
import { devices, webkit, type Page } from '@playwright/test'
import { officeText } from '../src/shared/office/officeText'
import { expect, skipNews, test } from './app'

const LETTER = {
  mittente: 'Mario Rossi\nVia Inventata 99\n00100 Roma',
  destinatario: 'Palestra Corpo Libero\nVia di Fantasia 1\n20121 Milano',
  oggetto: 'Disdetta abbonamento',
  testo: 'Gentili Signori,\n\ncomunico la disdetta dell’abbonamento n. 778899.\n\nCordiali saluti\nMario Rossi',
  chiusura: 'Cordiali saluti'
}
const ANSWER = `Ecco la lettera.\n\n\`\`\`lettera\n${JSON.stringify(LETTER)}\n\`\`\``
const pad = (value: number) => String(value).padStart(2, '0')
/** A day some days from now, as a contract writes it. */
const inDays = (days: number) => {
  const day = new Date()
  day.setDate(day.getDate() + days)
  return `${pad(day.getDate())}/${pad(day.getMonth() + 1)}/${day.getFullYear()}`
}

/** Keeps the bytes of the next file the page saves: Electron raises no download event. */
const catchFile = (page: Page) =>
  page.evaluate(() => {
    const make = URL.createObjectURL.bind(URL)
    URL.createObjectURL = (blob) => {
      void (blob as Blob).arrayBuffer().then((bytes) => {
        ;(window as any).saved = Array.from(new Uint8Array(bytes))
      })
      return make(blob)
    }
  })
/** The file caught. */
async function caught(page: Page): Promise<Buffer> {
  await expect.poll(() => page.evaluate(() => (window as any).saved?.length ?? 0)).toBeGreaterThan(100)
  const bytes = await page.evaluate(() => (window as any).saved as number[])
  await page.evaluate(() => ((window as any).saved = undefined))
  return Buffer.from(bytes)
}

test('a letter from a contract is corrected, signed and saved as PDF and Word', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  const contract = `Contratto. Scadenza ${inDays(100)}. Disdetta con preavviso di 60 giorni.`
  await (await chooser).setFiles({ name: 'palestra.txt', mimeType: 'text/plain', buffer: Buffer.from(contract) })
  await expect(window.getByText('palestra.txt')).toBeVisible()
  ollama.replies.push(ANSWER)
  await window.locator('#messaggio').fill('Scrivi la disdetta della palestra Corpo Libero. Sono Mario Rossi')
  await window.getByRole('button', { name: 'Invia' }).click()

  const card = window.getByRole('region', { name: 'Lettera' })
  const sender = card.getByLabel('Mittente')
  // Nobody said these addresses, nor that number.
  await expect(sender).toHaveValue('Mario Rossi')
  await expect(card.getByLabel('Destinatario')).toHaveValue('Palestra Corpo Libero')
  await expect(card.getByLabel('Testo')).toHaveValue(/abbonamento n\. ________\.$/)
  await expect(card.getByText('Fioca non lo inventa')).toBeVisible()
  const by = new Date()
  by.setDate(by.getDate() + 40)
  await expect(card.getByText(/^Da mandare entro il/)).toContainText(
    by.toLocaleDateString('it-IT', { dateStyle: 'long' })
  )

  await sender.fill('Mario Rossi\nVia Garibaldi 8\n20121 Milano')
  await expect(card.getByLabel('Luogo')).toHaveValue('Milano')
  await card.getByLabel('Destinatario').fill('Palestra Corpo Libero\nCorso Italia 3\n20122 Milano')
  await card.getByLabel('Testo').fill('Gentili Signori,\n\ncomunico la disdetta dell’abbonamento n. 42.')
  await expect(card.getByText('Fioca non lo inventa')).toHaveCount(0)

  await card.getByRole('button', { name: 'Metti la firma' }).click()
  const pad = window.getByRole('img', { name: 'Disegna qui la firma' })
  const box = (await pad.boundingBox())!
  await window.mouse.move(box.x + 60, box.y + 120)
  await window.mouse.down()
  await window.mouse.move(box.x + 200, box.y + 60, { steps: 6 })
  await window.mouse.move(box.x + 300, box.y + 140, { steps: 6 })
  await window.mouse.up()
  await window.getByRole('button', { name: 'Usa questa firma' }).click()
  await expect(card.getByText('Con la tua firma')).toBeVisible()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/letter.png` })

  await catchFile(window)
  await card.getByRole('button', { name: 'Salva Word' }).click()
  const word = await caught(window)
  expect(await officeText(new Uint8Array(word), 'docx')).toContain('Corso Italia 3')
  await card.getByRole('button', { name: 'Salva PDF' }).click()
  const pdf = await caught(window)
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  if (process.env.SHOT) {
    const { writeFileSync } = await import('node:fs')
    writeFileSync(`${process.env.SHOT}/letter.pdf`, pdf)
    writeFileSync(`${process.env.SHOT}/letter.docx`, word)
  }
})

test('from the phone a letter is saved too, without the signature and the kept sender', async ({ fioca }) => {
  fioca.ollama.replies.push(ANSWER)
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await phone.locator('#messaggio').fill('Scrivi la disdetta della palestra')
    await phone.getByRole('button', { name: 'Invia' }).tap()
    const card = phone.getByRole('region', { name: 'Lettera' })
    await expect(card.getByLabel('Oggetto')).toHaveValue('Disdetta abbonamento')
    await expect(card.getByText('Tienilo su questo computer')).toHaveCount(0)
    await expect(card.getByRole('button', { name: 'Metti la firma' })).toHaveCount(0)
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/letter-phone.png` })
    await catchFile(phone)
    await card.getByRole('button', { name: 'Salva PDF' }).tap()
    expect((await caught(phone)).subarray(0, 5).toString()).toBe('%PDF-')
  } finally {
    await browser.close()
  }
})
