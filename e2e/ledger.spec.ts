// «Spese e acquisti»: the year put together from the papers of every project, and the things bought with their warranty.
import { devices, webkit } from '@playwright/test'
import { expect, openEntry, skipNews, test } from './app'

const now = new Date()
const pad = (value: number) => String(value).padStart(2, '0')
/** A day some days from today: the first is as it is kept, the second as it is written. */
const day = (shift: number) => {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + shift)
  const [year, month, number] = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())]
  return { key: `${year}-${month}-${number}`, written: `${number}/${month}/${year}` }
}
const today = day(0)
const facts = (kind: string, what: string, cents: number, on: string) => ({
  kind,
  days: [],
  people: [],
  sums: [{ what, cents, day: on, page: null }]
})

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'casa', nome: 'Casa', nota: '' }
      ]
    },
    projectDocuments: [
      {
        project: 'casa',
        name: 'Garanzia lavatrice',
        text: `Lavatrice. Data di acquisto: ${today.written}. Garanzia di 24 mesi. Importo: 449,00 euro.`,
        facts: facts('receipt', 'Lavatrice', 44_900, today.key)
      },
      { project: 'casa', name: 'luce.pdf', text: 'Bolletta.', facts: facts('bill', 'Luce', 9_420, today.key) },
      // The same bill, photographed too and kept in another project.
      { name: 'Bolletta luce foto', text: 'Bolletta.', facts: facts('bill', 'Bolletta della luce', 9_420, today.key) },
      { name: 'gas.pdf', text: 'Bolletta.', facts: facts('bill', 'Gas', 7_100, '') },
      { name: 'ferramenta.txt', text: `Ferramenta. ${today.written}. Totale pagato 20,00 euro.` },
      { name: 'appunti.txt', text: 'Niente soldi qui.' }
    ]
  }
})

test('the total is the sum of the lines, nothing counts twice, and each line opens its paper', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await openEntry(window, 'Spese e acquisti')
  const sheet = window.getByRole('dialog', { name: 'Spese e acquisti' })
  const total = sheet.getByRole('status', { name: 'Totale' })
  await expect(total).toContainText(/543,20/)
  await expect(total).toContainText('2 spese · 2 fuori dal totale')
  const out = sheet.getByRole('region', { name: 'Fuori dal totale' })
  await expect(out.getByText(/già contata: /)).toBeVisible()
  await expect(out.getByText(/senza data/)).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/ledger.png` })

  // One category, then one month: the total follows.
  await sheet.getByRole('button', { name: 'Acquisti', exact: true }).click()
  await expect(total).toContainText(/449,00/)
  await sheet.getByRole('button', { name: 'Tutte' }).click()
  const other = new Date(now.getFullYear(), (now.getMonth() + 1) % 12, 1).toLocaleDateString('it-IT', { month: 'long' })
  await sheet.getByRole('button', { name: new RegExp(`^${other}: `) }).click()
  await expect(sheet.getByText('Nessuna spesa qui.')).toBeVisible()
  await sheet.getByRole('button', { name: new RegExp(`^${other}: `) }).click()

  // The only paper with money never read is read with a click; nothing was asked of the model before.
  expect(ollama.questions).toHaveLength(0)
  ollama.chores.push(
    JSON.stringify({
      tipo: 'ricevuta',
      date: [],
      spese: [{ cosa: 'Ferramenta', importo: '20,00', giorno: today.key, parole: 'Totale pagato 20,00 euro' }],
      contatti: []
    })
  )
  await sheet.getByRole('button', { name: 'Leggi 1 documento nuovo' }).click()
  await expect(total).toContainText(/563,20/)
  await expect(sheet.getByRole('button', { name: /^Leggi/ })).toHaveCount(0)

  await sheet.getByRole('tab', { name: 'Le mie cose' }).click()
  const things = sheet.getByRole('list', { name: 'Le mie cose' })
  await expect(things.getByRole('listitem')).toHaveCount(1)
  await expect(things).toContainText('Lavatrice')
  await expect(things).toContainText('garanzia fino al')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/ledger-things.png` })
  await things.getByRole('button', { name: 'Apri «Garanzia lavatrice»' }).click()
  const viewer = window.getByRole('dialog', { name: 'Garanzia lavatrice' })
  await expect(viewer.getByText('Garanzia di 24 mesi')).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  await sheet.getByRole('tab', { name: 'Spese', exact: true }).click()
  await sheet.getByRole('button', { name: 'Apri nel foglio' }).click()
  await expect(window.getByRole('gridcell', { name: '449,00' })).toBeVisible()

  // ! What the papers say does not reach another device: the entry is not even there.
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    await expect(phone.getByRole('button', { name: 'Liste' })).toBeVisible()
    await expect(phone.getByRole('button', { name: 'Spese e acquisti' })).toHaveCount(0)
    await phone.getByRole('button', { name: 'Altro' }).first().tap()
    await expect(phone.getByRole('menuitem', { name: 'Questa settimana' })).toBeVisible()
    await expect(phone.getByRole('menuitem', { name: 'Spese e acquisti' })).toHaveCount(0)
  } finally {
    await browser.close()
  }
})
