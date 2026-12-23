// «Cosa mi è arrivato?»: the camera beside the plus, the card of a letter and of a bill, and the numbers in amber.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { devices, webkit, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'
import { paperPhoto } from './model/real'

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

/** Where the Mac reads too, the model is not asked for the numbers a second time. */
const READS = existsSync(resolve(__dirname, '../build/native/vision-helper'))
const year = new Date().getFullYear() + 1
const LETTER = ['CONDOMINIO VIA VERDI 8', 'Convocazione assemblea', `Delega entro il 15 marzo ${year}`]
const BILL = ['LUCE VIVA S.p.A.', 'Bolletta energia elettrica', 'Totale da pagare 87,42', `Scadenza 08/04/${year}`]

/** What the model answers about a letter. */
const facts = (more: Record<string, string>) =>
  JSON.stringify({
    nome: 'Convocazione',
    mittente: 'Condominio Via Verdi 8',
    dice: 'Il condominio ti convoca in assemblea.',
    da_fare: 'Andare o firmare la delega.',
    parole_data: `Delega entro il 15 marzo ${year}`,
    giorno: `${year}-03-15`,
    importo: '',
    ...more
  })

/** Photographs a paper with the camera button. */
async function photograph(page: Page, picture: Buffer): Promise<void> {
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Fotografa una carta' }).click()
  await (await chooser).setFiles({ name: 'carta.png', mimeType: 'image/png', buffer: picture })
}

test('a letter says by when and what to do, and goes in a project only with a click', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Una cosa a metà')
  ollama.chores.push('{"tipo":"lettera"}', facts({}))
  if (!READS) ollama.chores.push(JSON.stringify({ totale: '', giorno: `${year}-03-15` }))
  await photograph(window, await paperPhoto(window, LETTER))
  const card = window.getByRole('region', { name: 'Convocazione' })
  await expect(card).toBeVisible()
  // What was being written is still there.
  await expect(window.locator('#messaggio')).toHaveValue('Una cosa a metà')
  await expect(card.getByText('Il condominio ti convoca')).toBeVisible()
  await expect(card.getByText('Andare o firmare la delega.')).toBeVisible()
  await expect(card.getByLabel('Entro quando')).toHaveValue(`${year}-03-15`)
  await expect(card.getByRole('button', { name: 'Il punto della foto con la data' })).toBeVisible()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/paper-letter.png` })
  // The model wrote no answer of its own: nothing was streamed.
  expect(ollama.questions).toHaveLength(0)

  // The day is corrected by hand, and that is the one that goes in the document.
  await card.getByLabel('Entro quando').fill(`${year}-03-16`)
  await card.getByRole('button', { name: 'Metti nel progetto' }).click()
  await card.getByRole('button', { name: 'Progetto: Personale' }).click()
  await window.getByRole('menuitemradio', { name: 'Casa' }).click()
  const documents = () => window.evaluate(async () => (globalThis as any).lume.documentiProgetti())
  expect(JSON.stringify(await documents())).not.toContain('Convocazione')
  await card.getByRole('button', { name: 'Metti', exact: true }).click()
  await expect(card.getByText('«Convocazione Condominio Via Verdi 8» è nel progetto Casa.')).toBeVisible()
  const text = await window.evaluate(() =>
    (globalThis as any).lume.projectDocs.read('casa', 'Convocazione Condominio Via Verdi 8')
  )
  expect(text).toContain(`Scadenza: 16/03/${year}.`)

  // The reminder says its words before anything is written; here writing is off, and it says so.
  await card.getByRole('button', { name: 'Ricordamelo' }).click()
  await expect(card.getByText(/«Scadenza: Convocazione · Condominio Via Verdi 8/)).toBeVisible()
  await card.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(card.getByRole('alert')).toContainText('Proponi eventi e promemoria')

  // Asked again, the paper already in a project is not offered twice.
  await window.getByRole('button', { name: 'Rifai', exact: true }).click()
  await expect(card.getByText('è nel progetto Casa.')).toBeVisible()
  await expect(card.getByRole('button', { name: 'Metti nel progetto' })).toHaveCount(0)

  ollama.replies.push('Ecco la risposta.')
  await card.getByRole('button', { name: 'Rispondi' }).click()
  await expect(window.getByText('Ecco la risposta.')).toBeVisible()
  // The model knows the paper, without seeing the photo again.
  expect(ollama.contexts.at(-1)).toContain('Convocazione da Condominio Via Verdi 8')
  // ! Marked as a reading of documents: with an online model it would be taken away.
  expect(ollama.contexts.at(-1)).toMatch(/Convocazione da Condominio[^{]*"tool_name":"cerca_documenti"/)
  expect(ollama.asked.at(-1)?.images).toBe(0)
})

test('a sum read in two ways is amber until the right one is tapped', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const day = `${year}-04-08`
  const wrong = facts({ nome: 'Bolletta della luce', parole_data: 'Scadenza', giorno: day, importo: '81,42' })
  ollama.chores.push('{"tipo":"bolletta"}', wrong)
  if (!READS) ollama.chores.push(JSON.stringify({ totale: '87,42', giorno: day }))
  await photograph(window, await paperPhoto(window, BILL))
  const card = window.getByRole('region', { name: 'Bolletta della luce' })
  await expect(card.getByText('Letto in due modi. Qual è giusto?')).toBeVisible()
  await expect(card.getByRole('button', { name: 'Metti nel progetto' })).toBeDisabled()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/paper-amber.png` })
  await card.getByRole('button', { name: 'Giusto: 87,42' }).click()
  await expect(card.getByLabel('Importo in euro')).toHaveValue('87,42')
  await expect(card.getByText('Letto in due modi. Qual è giusto?')).toHaveCount(0)
  await expect(card.getByRole('button', { name: 'Metti nel progetto' })).toBeEnabled()
})

test('a receipt and a business card open the cards they already had', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const receipt = ['ELETTRO CASA', 'DOCUMENTO COMMERCIALE', 'TOTALE COMPLESSIVO 47,10', '12-03-2026 18:42']
  ollama.chores.push(
    '{"tipo":"scontrino"}',
    JSON.stringify({ cosa: 'Tostapane', totale: '41,10', giorno: '2026-03-12' })
  )
  if (!READS) ollama.chores.push(JSON.stringify({ totale: '47,10', giorno: '2026-03-12' }))
  await photograph(window, await paperPhoto(window, receipt))
  const card = window.getByRole('region', { name: 'Scontrino e garanzia' })
  await expect(card.getByLabel('Cosa hai comprato')).toHaveValue('Tostapane')
  await expect(card.getByLabel('Data di acquisto')).toHaveValue('2026-03-12')
  await expect(card.getByRole('button', { name: 'Metti nel progetto' })).toBeDisabled()
  await card.getByRole('button', { name: 'Giusto: 47,10' }).click()
  await expect(card.getByLabel('Importo in euro')).toHaveValue('47,10')
  await expect(card.getByRole('button', { name: 'Metti nel progetto' })).toBeEnabled()

  // The suggestions asked after the first answer must not take the next ones.
  ollama.chores.length = 0
  ollama.chores.push(
    '{"tipo":"biglietto"}',
    JSON.stringify({
      nome: 'Anna Bianchi',
      azienda: '',
      ruolo: '',
      telefono: '333 1234567',
      email: '',
      indirizzo: '',
      sito: ''
    })
  )
  await photograph(window, await paperPhoto(window, ['Anna Bianchi', '333 1234567']))
  await expect(window.getByText('È un biglietto da visita')).toBeVisible()
  await expect(window.getByLabel('Telefono')).toHaveValue('333 1234567')
})

test('from the phone the camera opens, and the paper is added to a project', async ({ fioca }) => {
  const { ollama, address } = fioca
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await expect(phone.locator('#messaggio')).toBeEnabled()
    await expect(phone.locator('input[data-paper]')).toHaveAttribute('capture', 'environment')
    ollama.chores.push('{"tipo":"lettera"}', facts({}))
    if (!READS) ollama.chores.push(JSON.stringify({ totale: '', giorno: `${year}-03-15` }))
    await photograph(phone, await paperPhoto(phone, LETTER))
    const card = phone.getByRole('region', { name: 'Convocazione' })
    await expect(card.getByLabel('Entro quando')).toHaveValue(`${year}-03-15`)
    await card.scrollIntoViewIfNeeded()
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/paper-phone.png` })
    // Without the access code a phone writes no reminder.
    await card.getByRole('button', { name: 'Ricordamelo' }).tap()
    await card.getByRole('button', { name: 'Aggiungi', exact: true }).tap()
    await expect(card.getByRole('alert')).toBeVisible()
    await card.getByRole('button', { name: 'Metti nel progetto' }).tap()
    await card.getByRole('button', { name: 'Metti', exact: true }).tap()
    await expect(card.getByText('è nel progetto Personale.')).toBeVisible()
  } finally {
    await browser.close()
  }
})
