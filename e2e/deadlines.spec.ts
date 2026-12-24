// The deadlines of the documents in the week sheet: opened at their page, taken away, and turned into a reminder.
import { devices, webkit } from '@playwright/test'
import { expect, openEntry, skipNews, test } from './app'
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
/** How a month is named on the row. */
const monthName = (day: Date) => new RegExp(`^${day.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}:`)

test.use({
  extra: {
    settings: {
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'auto', nome: 'Auto', nota: '' }
      ]
    },
    chats: [
      {
        id: 'dentista',
        title: 'Il dentista',
        question: 'Metti il dentista',
        daysAgo: 1,
        answer: {
          calendarEvent: { proposal: { title: 'Dentista', start: `${key(inDays(100))} 09:00` }, state: 'added' }
        }
      }
    ],
    projectDocuments: [
      {
        name: 'contratto-palestra.pdf',
        text: `[pagina 1]\nPalestra Corpo Libero. Scadenza ${written(inDays(70))}.\n\n[pagina 3]\nDisdetta con preavviso di 60 giorni.`
      },
      {
        project: 'auto',
        name: 'polizza_auto.pdf',
        text: `[pagina 1]\nCondizioni.\n\n[pagina 2]\nLa polizza scade il ${written(inDays(40))}.`
      },
      { name: 'appunti.txt', text: `Riunione il ${written(inDays(5))}: nessuna novità.` }
    ]
  }
})

test('a deadline opens its page, is taken away, and proposes a reminder', async ({ fioca }) => {
  const { app, window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const calendar = process.platform === 'darwin' ? await fakeCalendar(app, window) : null
  await openEntry(window, 'Questa settimana')
  const list = window.getByRole('region', { name: 'Dai tuoi documenti' })
  await expect(list.getByRole('listitem')).toHaveCount(3)
  const cancel = list.getByRole('listitem').first()
  await expect(cancel).toContainText('contratto palestra')
  await expect(cancel).toContainText('Ultimo giorno per la disdetta')
  await expect(cancel).toContainText('tra 10 giorni')
  await expect(list).not.toContainText('appunti')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/deadlines.png` })

  await cancel.getByRole('button', { name: /contratto-palestra\.pdf/ }).click()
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

test('the coming months hold every project, move with the arrows and open the document and the chat', async ({
  fioca
}) => {
  const { app, window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await openEntry(window, 'Questa settimana')
  const sheet = window.getByRole('dialog', { name: 'Questa settimana' })
  const months = sheet.getByRole('region', { name: 'I prossimi mesi' })
  const button = months.getByRole('button', { name: 'I prossimi mesi' })
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  await expect(months.getByRole('toolbar')).toHaveCount(0)
  await button.click()
  const row = months.getByRole('toolbar', { name: 'Mesi' })
  // This month is the first: none of those already gone.
  await expect(row.getByRole('button').first()).toHaveAttribute('aria-current', 'date')

  // One stop for the whole row; the arrows go only where there is something, and stop at the last.
  const full = row.locator('button:enabled')
  const count = await full.count()
  expect(count).toBeGreaterThan(1)
  await button.press('Tab')
  await expect(full.first()).toBeFocused()
  await window.keyboard.press('ArrowLeft')
  await expect(full.first()).toBeFocused()
  for (let at = 1; at < count; at++) {
    await window.keyboard.press('ArrowRight')
    await expect(full.nth(at)).toBeFocused()
  }
  await window.keyboard.press('ArrowRight')
  await expect(full.last()).toBeFocused()
  await expect(row.locator('button[tabindex="0"]')).toHaveCount(1)
  await window.keyboard.press('Home')
  await expect(full.first()).toBeFocused()
  await window.keyboard.press('End')
  await window.keyboard.press('Enter')
  await expect(full.last()).toHaveAttribute('aria-expanded', 'true')
  const dentist = months.getByRole('listitem').filter({ hasText: 'Dentista' })
  await expect(dentist).toContainText('tra 100 giorni · Personale')
  if (process.env.SHOT)
    for (const theme of ['dark', 'light']) {
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1200, 800))
      await window.evaluate((light) => document.documentElement.classList.toggle('light', light), theme === 'light')
      await window.waitForTimeout(400)
      await window.screenshot({ path: `${process.env.SHOT}/week-months-${theme}.png` })
    }

  // The document of another project, at its page.
  await row.getByRole('button', { name: monthName(inDays(40)) }).click()
  const policy = months.getByRole('listitem').filter({ hasText: 'polizza auto' })
  await expect(policy).toContainText('tra 40 giorni · Auto')
  await policy.getByRole('button', { name: 'Apri «polizza_auto.pdf, pag. 2»' }).click()
  const viewer = window.getByRole('dialog', { name: 'polizza_auto.pdf' })
  await expect(viewer.getByText('La polizza scade')).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  // Taken away from the list, a deadline leaves the row too.
  const list = sheet.getByRole('region', { name: 'Dai tuoi documenti' })
  await list.getByRole('button', { name: 'Togli: polizza auto' }).click()
  await expect(policy).toHaveCount(0)

  await row.getByRole('button', { name: monthName(inDays(100)) }).click()
  await dentist.getByRole('button', { name: 'Apri la chat' }).click()
  await expect(sheet).toHaveCount(0)
  await expect(window.getByText('Metti il dentista')).toBeVisible()
})

test.describe('with nothing in the coming twelve months', () => {
  test.use({
    extra: { projectDocuments: [{ name: 'garanzia.txt', text: `La polizza scade il ${written(inDays(500))}.` }] }
  })
  test('there is no button of the coming months', async ({ fioca }) => {
    const { window } = fioca
    await expect(window.locator('#messaggio')).toBeEnabled()
    await openEntry(window, 'Questa settimana')
    await expect(window.getByRole('region', { name: 'Dai tuoi documenti' }).getByRole('listitem')).toHaveCount(1)
    await expect(window.getByRole('button', { name: 'I prossimi mesi' })).toHaveCount(0)
  })
})

test('from the phone the week sheet only says where the deadlines are', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    await openEntry(phone, 'Questa settimana')
    await expect(phone.getByText('si vedono nella finestra di Fioca')).toBeVisible()
    await expect(phone.getByText('polizza')).toHaveCount(0)
    await expect(phone.getByRole('button', { name: 'I prossimi mesi' })).toHaveCount(0)
  } finally {
    await browser.close()
  }
})
