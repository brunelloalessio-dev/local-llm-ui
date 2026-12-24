// «Fascicolo» of a project: the answers on top, each with its document, the reading of a new one, and the phone.
import { devices, webkit } from '@playwright/test'
import { expect, openEntry, skipNews, test } from './app'

const now = new Date()
const year = now.getFullYear()
const pad = (value: number) => String(value).padStart(2, '0')
/** A day some days from today, as the facts keep it. */
const day = (shift: number) => {
  const date = new Date(year, now.getMonth(), now.getDate() + shift)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
const today = day(0)

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'auto', nome: 'Auto', nota: '' }
      ]
    },
    projectDocuments: [
      {
        project: 'auto',
        name: 'polizza auto.pdf',
        text: `[pagina 1]\nPolizza auto. La copertura vale per dodici mesi.\n\n[pagina 2]\nPremio pagato.`,
        facts: {
          kind: 'policy',
          days: [{ what: 'Assicurazione', day: day(70), page: 1 }],
          sums: [{ what: 'Premio', cents: 61000, day: today, page: 2 }],
          people: [{ name: 'Agenzia Lodi', phone: '02 5550101', email: '', page: 1 }]
        }
      },
      {
        project: 'auto',
        name: 'officina.txt',
        text: `Officina Rossi. Tagliando del ${today}. Totale pagato 320,00 euro.`
      }
    ]
  }
})

test('the page answers without the model, and reads a new document only with the button', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Azioni del progetto Auto' }).click()
  await window.getByRole('menuitem', { name: 'Fascicolo' }).click()
  const sheet = window.getByRole('dialog', { name: 'Fascicolo: Auto' })
  await expect(sheet.getByText('Assicurazione fino al')).toBeVisible()
  await expect(sheet.getByText(`Speso nel ${year}`)).toBeVisible()
  await expect(sheet.getByText(/610,00\s€|€\s?610,00/).first()).toBeVisible()
  await expect(sheet.getByText('Agenzia Lodi')).toBeVisible()
  expect(ollama.questions).toHaveLength(0)

  // The row of months: the one with the insurance is open by itself, and a click on another shows that one.
  const line = sheet.getByRole('region', { name: 'Linea del tempo' })
  await expect(line.getByRole('listitem')).toHaveCount(1)
  await expect(line.getByRole('listitem')).toContainText('Assicurazione')
  const month = now.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  await line.getByRole('button', { name: `${month}: 2 cose` }).click()
  await expect(line.getByRole('listitem')).toHaveCount(2)
  await expect(line.getByText('Documento aggiunto')).toHaveCount(2)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/timeline.png` })
  // With the keyboard: the arrow goes to the next month that has something, and Enter opens it.
  await window.keyboard.press('ArrowRight')
  await expect(line.getByRole('button', { name: /: 1 cosa$/ })).toBeFocused()
  await window.keyboard.press('Enter')
  await expect(line.getByRole('listitem')).toHaveCount(1)
  await expect(line.getByRole('listitem')).toContainText('Assicurazione')

  ollama.chores.push(
    JSON.stringify({
      tipo: 'ricevuta',
      date: [],
      spese: [
        { cosa: 'Tagliando', importo: '320,00', giorno: today, parole: 'Totale pagato 320,00 euro' },
        // ! Not written in the document: it must not reach the page.
        { cosa: 'Gomme', importo: '450,00', giorno: today, parole: 'gomme' }
      ],
      contatti: []
    })
  )
  await sheet.getByRole('button', { name: 'Leggi 1 documento nuovo' }).click()
  await expect(sheet.getByText(/930,00\s€|€\s?930,00/)).toBeVisible()
  await expect(sheet.getByText('2 documenti')).toBeVisible()
  await expect(sheet.getByText('Gomme')).toHaveCount(0)
  await expect(sheet.getByRole('button', { name: /^Leggi/ })).toHaveCount(0)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/dossier.png` })

  // A figure opens its document at its page.
  await sheet.getByRole('button', { name: 'Apri «polizza auto.pdf, pag. 1»' }).first().click()
  const viewer = window.getByRole('dialog', { name: 'polizza auto.pdf' })
  await expect(viewer.getByText('La copertura vale per dodici mesi.')).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  await expect(sheet.getByRole('button', { name: 'Stampa' })).toBeVisible()

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await expect(phone.locator('#messaggio')).toBeEnabled()
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    await phone.getByRole('button', { name: 'Azioni del progetto Auto' }).tap()
    await phone.getByRole('menuitem', { name: 'Fascicolo' }).tap()
    const there = phone.getByRole('dialog', { name: 'Fascicolo: Auto' })
    await expect(there.getByText('polizza auto.pdf')).toBeVisible()
    await expect(there.getByText('Scadenze e spese si vedono nella finestra di Fioca sul computer.')).toBeVisible()
    // ! Nothing read in the documents reaches another device.
    await expect(there.getByText('Assicurazione')).toHaveCount(0)
    await expect(there.getByText('Agenzia Lodi')).toHaveCount(0)
    await expect(there.getByRole('button', { name: /^Leggi/ })).toHaveCount(0)
    // Its own rise from the bottom must be over.
    if (process.env.SHOT) await phone.waitForTimeout(600)
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/dossier-phone.png` })
  } finally {
    await browser.close()
  }
})

test('the sheet for a phone call takes the number from the bill and is kept in the project', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Azioni del progetto Auto' }).click()
  await window.getByRole('menuitem', { name: 'Fascicolo' }).click()
  const sheet = window.getByRole('dialog', { name: 'Fascicolo: Auto' })
  await sheet.getByRole('button', { name: 'Foglio per la telefonata' }).click()
  await expect(sheet.getByText('Nessuna bolletta nei documenti.')).toBeVisible()
  await sheet.getByRole('textbox', { name: 'Chi chiami' }).fill('Agenzia Lodi')
  await sheet.getByRole('textbox', { name: 'Cosa chiedere' }).fill('Perché il premio è salito?')
  await sheet.getByRole('textbox', { name: 'Numero di pratica' }).fill('P-42')
  await sheet.getByRole('button', { name: 'Tieni nel progetto' }).click()
  await expect(sheet.getByText('Tenuto nei documenti del progetto.')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/call.png` })
  await sheet.getByRole('button', { name: 'Fascicolo: Auto' }).click()
  await expect(sheet.getByRole('button', { name: /Telefonata .*\d/ })).toBeVisible()
})

test('«Se non ci sono io» prints who to call, what falls due and the policies, each with its paper', async ({
  fioca
}) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  // The print dialog of the system would stay open: only the page made for it is looked at.
  await window.evaluate(() => void (globalThis.print = () => {}))
  await openEntry(window, 'Questa settimana')
  await window.getByRole('dialog').getByRole('button', { name: 'Se non ci sono io' }).click()
  const paper = window.locator('.paper-page')
  await expect(paper).toContainText('Agenzia Lodi')
  await expect(paper).toContainText('02 5550101')
  await expect(paper).toContainText('Assicurazione')
  await expect(paper).toContainText('Auto · polizza auto.pdf')
})
