// The deadlines of the documents in the week sheet: opened at their page, taken away, and turned into a reminder.
import { devices, webkit } from '@playwright/test'
import { expect, skipNews, test } from './app'
import { fakeCalendar } from './model/fakeCalendar'

const pad = (value: number) => String(value).padStart(2, '0')
/** A day some days from now. */
const inDays = (days: number) => {
  const day = new Date()
  day.setDate(day.getDate() + days)
  return day
}
const written = (day: Date) => `${pad(day.getDate())}/${pad(day.getMonth() + 1)}/${day.getFullYear()}`
const key = (day: Date) => `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`

test.use({
  extra: {
    projectDocuments: [
      {
        name: 'contratto-palestra.pdf',
        text: `[pagina 1]\nPalestra Corpo Libero. Scadenza ${written(inDays(70))}.\n\n[pagina 3]\nDisdetta con preavviso di 60 giorni.`
      },
      { name: 'polizza_auto.pdf', text: `[pagina 1]\nLa polizza scade il ${written(inDays(40))}.` },
      { name: 'appunti.txt', text: `Riunione il ${written(inDays(5))}: nessuna novità.` }
    ]
  }
})

test('a deadline opens its page, is taken away, and proposes a reminder', async ({ fioca }) => {
  const { app, window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const calendar = process.platform === 'darwin' ? await fakeCalendar(app, window) : null
  await window.getByRole('button', { name: 'Questa settimana' }).click()
  const list = window.getByRole('region', { name: 'Dai tuoi documenti' })
  await expect(list.getByRole('listitem')).toHaveCount(3)
  const cancel = list.getByRole('listitem').first()
  await expect(cancel).toContainText('contratto palestra')
  await expect(cancel).toContainText('Ultimo giorno per la disdetta')
  await expect(cancel).toContainText('tra 10 giorni')
  await expect(list).not.toContainText('appunti')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/deadlines.png` })

  await cancel.getByRole('button', { name: /: apri contratto-palestra\.pdf$/ }).click()
  const viewer = window.getByRole('dialog', { name: 'contratto-palestra.pdf' })
  await expect(viewer.getByText('preavviso di 60 giorni')).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  const policy = list.getByRole('listitem').filter({ hasText: 'polizza auto' })
  await policy.getByRole('button', { name: 'Togli' }).click()
  await expect(policy).toHaveCount(0)
  await list.getByRole('button', { name: 'Annulla' }).click()
  await expect(policy).toHaveCount(1)

  if (!calendar) return
  await cancel.getByRole('button', { name: 'Ricordamelo prima' }).click()
  await expect(cancel.getByText(/Ultimo giorno per la disdetta: contratto palestra/)).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/deadline-reminder.png` })
  expect(calendar.added()).toEqual([])
  await cancel.getByRole('button', { name: 'Aggiungi' }).click()
  await expect(cancel.getByText('Aggiunto ai Promemoria.')).toBeVisible()
  const [added] = calendar.added()
  expect(added.slice(0, 4)).toEqual(['remind', expect.stringContaining('contratto palestra'), key(inDays(3)), '1'])
})

test('from the phone the week sheet only says where the deadlines are', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    await phone.getByRole('button', { name: 'Questa settimana' }).tap()
    await expect(phone.getByText('si vedono nella finestra di Fioca')).toBeVisible()
    await expect(phone.getByText('polizza')).toHaveCount(0)
  } finally {
    await browser.close()
  }
})
