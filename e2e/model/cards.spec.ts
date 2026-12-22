// Cards the real model draws in the chat: charts, a recipe, a contact, a program, a procedure.
// The numbers are those of the manual trials they replace (`piano/prove.md`).
import { expect, test } from '../app'
import { ask, attach, newChat, paperPhoto, realSettings } from './real'

test.use({ extra: { settings: realSettings({ codeRunOn: true }) } })

test('96: bars, a line and a ring are drawn, not written', async ({ fioca }) => {
  const { window } = fioca
  await newChat(window)
  await ask(window, 'fammi un grafico a barre delle spese: gasolio 412, spesa 298, bollette 201')
  await expect(window.locator('.recharts-bar-rectangle')).toHaveCount(3)
  await ask(window, 'ora lo stesso a linee')
  await expect(window.locator('.recharts-line-curve')).toHaveCount(1)
  await ask(window, 'e a torta')
  await expect(window.locator('.recharts-pie-sector')).toHaveCount(3)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/charts.png` })
})

test('125: a recipe is a card, its amounts follow the people and it goes in the list', async ({ fioca }) => {
  const { window } = fioca
  await newChat(window)
  await ask(window, 'dammi la ricetta della carbonara per 4')
  const card = window
    .locator('section, [role=region]')
    .filter({ has: window.getByRole('button', { name: 'Più persone' }) })
  await expect(card.last().getByText('4 persone')).toBeVisible()
  const pasta = card
    .last()
    .getByRole('listitem')
    .filter({ hasText: /spaghetti|pasta|rigatoni/i })
    .first()
  const grams = async () => Number(/(\d+)\s*g/.exec(await pasta.innerText())?.[1])
  const four = await grams()
  await card.last().getByRole('button', { name: 'Più persone' }).click()
  await card.last().getByRole('button', { name: 'Più persone' }).click()
  await expect(card.last().getByText('6 persone')).toBeVisible()
  expect(await grams()).toBe(Math.round(four * 1.5))
  await expect(
    card
      .last()
      .getByRole('button', { name: /^Avvia un timer/ })
      .first()
  ).toBeVisible()
  await card.last().getByRole('button', { name: 'Metti in lista' }).click()
  await expect(card.last().getByRole('button', { name: /^Nella lista/ })).toBeVisible()
})

test('122: a business card becomes a contact', async ({ fioca }) => {
  const { window } = fioca
  await newChat(window)
  const lines = [
    'TENDE VERDI SRL',
    '',
    'Anna Verdi',
    'Responsabile vendite',
    '',
    'Tel. 333 1234567',
    'anna@tendeverdi.it'
  ]
  const buffer = await paperPhoto(window, [...lines, 'Via Roma 12, 20121 Milano'], { width: 1000, height: 640 })
  await attach(window, 'Foto', [{ name: 'biglietto.png', mimeType: 'image/png', buffer }])
  await expect(window.getByAltText('Foto allegata')).toBeVisible()
  await ask(window, 'salvami questo contatto')
  const card = window.getByRole('region', { name: 'Contatto' })
  await expect(card.getByLabel('Nome')).toHaveValue('Anna Verdi')
  await expect(card.getByLabel('Email')).toHaveValue('anna@tendeverdi.it')
  await expect(card.getByText('Numero valido: +39 333 123 4567')).toBeVisible()
})

test('36: a program in JavaScript is proposed and gives the right number', async ({ fioca }) => {
  const { window } = fioca
  await newChat(window)
  // With Web on a program is never offered.
  await window.getByRole('button', { name: 'Ricerca web' }).click()
  await ask(window, 'Quanti giorni mancano a Natale? Calcolalo con un programma in JavaScript')
  await expect(window.getByText(/Gira dentro Fioca, senza rete/)).toBeVisible()
  await window.getByRole('button', { name: 'Esegui', exact: true }).click()
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const christmas = Date.UTC(now.getFullYear() + (now.getMonth() === 11 && now.getDate() > 25 ? 1 : 0), 11, 25)
  await expect(window.getByText('Uscita')).toBeVisible()
  await expect(
    window
      .locator('pre')
      .filter({ hasText: new RegExp(`(^|\\D)${(christmas - today) / 86_400_000}(\\D|$)`) })
      .last()
  ).toBeVisible()
})

test('19: the model picks the saved procedure by itself and follows its steps', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Le mie istruzioni' }).click()
  const sheet = window.getByRole('dialog')
  await sheet.getByRole('button', { name: /Nuova procedura/ }).click()
  await sheet.getByRole('textbox', { name: 'Nome' }).fill('Chiusura mese')
  await sheet.getByRole('textbox', { name: 'A cosa serve' }).fill('Chiude i conti del mese: spese e riepilogo')
  await sheet
    .getByRole('textbox', { name: 'Testo' })
    .fill('1. Chiedi le spese del mese\n2. Somma per categoria\n3. Scrivi il riepilogo')
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await window.keyboard.press('Escape')
  await newChat(window)
  await ask(window, 'mi fai la chiusura del mese? Spese: gasolio 60, gasolio 40, cinema 20')
  await expect(window.getByText('Segue la procedura «Chiusura mese»').first()).toBeVisible()
  await expect(window.getByRole('region', { name: 'Il piano' }).getByRole('listitem')).toHaveText([
    /^Chiedi le spese del mese/,
    /^Somma per categoria/,
    /^Scrivi il riepilogo/
  ])
})

test('the photo of a receipt becomes a warranty to put in a project', async ({ fioca }) => {
  const { window } = fioca
  await newChat(window)
  const lines = ['ELETTRO CASA SRL', 'DOCUMENTO COMMERCIALE', 'Lavatrice 8kg   499,00', 'TOTALE COMPLESSIVO 499,00']
  const buffer = await paperPhoto(window, [...lines, '12-03-2026 18:42'])
  await attach(window, 'Foto', [{ name: 'scontrino.png', mimeType: 'image/png', buffer }])
  await expect(window.getByAltText('Foto allegata')).toBeVisible()
  const answer = await ask(window, 'Ho comprato la lavatrice')
  const card = window.getByRole('region', { name: 'Scontrino e garanzia' })
  await expect(card.getByLabel('Cosa hai comprato')).toHaveValue('lavatrice')
  await expect(card.getByLabel('Data di acquisto')).toHaveValue('2026-03-12')
  await expect(card.getByLabel('Importo in euro')).toHaveValue('499,00')
  // The card is one: the model does not draw another, nor say that it is done.
  expect(answer.content).not.toMatch(/```|\|.*\|/)
  expect(answer.content).not.toMatch(/ho (?:salvato|registrato|aggiunto|messo)/i)
})
