// The morning sheet: put together from the documents without the model, with two lines the model may add.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { devices, webkit } from '@playwright/test'
import { BILLS, billText } from '../test/billFiles'
import { expect, openEntry, skipNews, test } from './app'

/** A day some days from now, as it is written on a paper. */
const written = (days: number) => {
  const now = new Date()
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  return [day.getDate(), day.getMonth() + 1, day.getFullYear()].map((part) => String(part).padStart(2, '0')).join('/')
}

test.use({
  extra: {
    chats: [
      {
        id: 'run',
        title: 'Offerte della settimana',
        question: 'Le offerte',
        daysAgo: 0,
        fields: { automatic: true, automationId: 'pronta-offerte' }
      }
    ],
    projectDocuments: [
      ...BILLS.map(({ name, pages }) => ({ name, text: billText(pages) })),
      { name: 'polizza_auto.pdf', text: `[pagina 1]\nLa polizza scade il ${written(5)}.` },
      { name: 'contratto.pdf', text: `[pagina 1]\nIl contratto scade il ${written(60)}.` }
    ]
  }
})

test('the sheet says what waits and where it comes from, and the model only adds two lines', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Stamattina' }).click()
  const sheet = window.getByRole('dialog').first()
  const waiting = sheet.getByRole('region', { name: 'Aspetta te' })
  await expect(waiting.getByText(/Scadenza: polizza auto, .* \(tra 5 giorni\)/)).toBeVisible()
  await expect(waiting.getByText(/Bolletta luce più cara: .* prima /)).toBeVisible()
  await expect(waiting.getByText('Offerte della settimana')).toBeVisible()
  // Two months away is not for this morning.
  await expect(sheet).not.toContainText('contratto')
  await expect(sheet.getByText('Calendario: lettura spenta. Si accende in Impostazioni.')).toBeVisible()
  expect(ollama.questions).toHaveLength(0)

  // Lines with a figure that is not on the sheet are not shown; the next ones are.
  ollama.chores.push('Oggi paghi 999 euro.', 'Giornata tranquilla: non rimandare la polizza.')
  await sheet.getByRole('button', { name: 'Scrivi due righe' }).click()
  await expect(sheet.getByText(/non tornavano con il foglio/)).toBeVisible()
  await expect(sheet).not.toContainText('999')
  await sheet.getByRole('button', { name: 'Scrivi due righe' }).click()
  await expect(sheet.getByText('Giornata tranquilla: non rimandare la polizza.')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/morning.png` })

  await waiting.getByRole('button', { name: /polizza_auto\.pdf/ }).click()
  const viewer = window.getByRole('dialog', { name: 'polizza_auto.pdf' })
  await expect(viewer.getByText(/La polizza scade/)).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  // Closed and opened again, the lines of today are still there; an answer opens its chat.
  await window.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await window.getByRole('button', { name: 'Stamattina' }).click()
  await expect(sheet.getByText('Giornata tranquilla: non rimandare la polizza.')).toBeVisible()
  await waiting.getByRole('button', { name: 'Automazioni' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(window.getByText('Le offerte')).toBeVisible()

  // ! What it says does not reach another device: the entry is not even there.
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    await expect(phone.getByRole('button', { name: 'Liste' })).toBeVisible()
    await expect(phone.getByRole('button', { name: 'Stamattina' })).toHaveCount(0)
    await phone.getByRole('button', { name: 'Altro' }).first().tap()
    await expect(phone.getByRole('menuitem', { name: 'Questa settimana' })).toBeVisible()
    await expect(phone.getByRole('menuitem', { name: 'Stamattina' })).toHaveCount(0)
  } finally {
    await browser.close()
  }
})

test('its automation has only a time, and trying it opens the sheet without a chat', async ({ fioca }) => {
  const { window } = fioca
  await openEntry(window, 'Automazioni')
  const sheet = window.getByRole('dialog').first()
  await sheet.getByRole('button', { name: /^Aggiungine una pronta/ }).click()
  await sheet.getByRole('button', { name: /07:00 Il foglio del mattino Pronta/ }).click()
  await expect(sheet.getByLabel('A che ora')).toHaveValue('07:00')
  await expect(sheet.getByRole('textbox', { name: 'Cosa deve chiedere' })).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await sheet.getByRole('button', { name: /07:00 Il foglio del mattino/ }).click()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/morning-automation.png` })
  await sheet.getByRole('button', { name: 'Prova ora' }).click()
  await expect(sheet.getByRole('region', { name: 'Aspetta te' })).toBeVisible()
  await expect(window.getByRole('dialog')).toHaveCount(1)
})

test('the news come from the newspapers one chooses', async ({ fioca }) => {
  const { window } = fioca
  const asked: string[] = []
  // A newspaper of this computer, so that the test never goes online.
  const paper = createServer((req, res) => {
    asked.push(String(req.url))
    const item = (n: number) => `<item><title>Notizia ${n}</title><link>https://g.example/${n}</link></item>`
    res.end(`<rss version="2.0"><channel><title>G</title>${[1, 2, 3, 4].map(item).join('')}</channel></rss>`)
  })
  await new Promise<void>((ready) => paper.listen(0, '127.0.0.1', ready))
  const address = `http://127.0.0.1:${(paper.address() as AddressInfo).port}/rss`
  try {
    await expect(window.locator('#messaggio')).toBeEnabled()
    // ! Before the switch: the usual ones would be read, and they are real.
    await window.evaluate((feed) => (globalThis as any).lume.saveSettings({ morningFeeds: [feed] }), address)
    await window.reload()
    await window.getByRole('button', { name: 'Stamattina' }).click()
    const sheet = window.getByRole('dialog').first()
    await sheet.getByText('Scegli cosa mostrare').click()
    await sheet.getByRole('switch', { name: 'Notizie del giorno' }).click()
    const outside = sheet.getByRole('region', { name: 'Fuori' })
    await expect(outside.getByText('Notizia 3')).toBeVisible()
    await expect(outside.getByText('Notizia 4')).toHaveCount(0)
    await expect(outside.getByRole('link', { name: '127.0.0.1' }).first()).toHaveAttribute(
      'href',
      'https://g.example/1'
    )
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/morning-news.png` })
    await sheet.getByRole('textbox', { name: 'Un altro indirizzo RSS' }).fill('ciao')
    await sheet.getByRole('button', { name: 'Aggiungi' }).click()
    await expect(sheet.getByRole('alert')).toBeVisible()
    // Without newspapers there are no news, and nothing more is asked.
    await sheet.getByRole('button', { name: 'Togli 127.0.0.1' }).click()
    await expect(outside).toHaveCount(0)
    expect(asked).toEqual(['/rss'])
  } finally {
    paper.closeAllConnections()
    paper.close()
  }
})
