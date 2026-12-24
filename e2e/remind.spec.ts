// «Ricordamelo» under an answer: three clicks from the text to the reminder, and the estimate of a year of bills.
import { devices, webkit } from '@playwright/test'
import { expect, skipNews, test } from './app'
import { fakeCalendar } from './model/fakeCalendar'

const year = new Date().getFullYear() + 1

test('an answer becomes a reminder, with its day and its words', async ({ fioca }) => {
  const { app, window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const calendar = process.platform === 'darwin' ? await fakeCalendar(app, window) : null
  ollama.replies.push(`Certo.\n\nIl bollo della Panda si paga entro il 31 gennaio ${year}. Puoi farlo online.`)
  await window.locator('#messaggio').fill('Quando si paga il bollo?')
  await window.getByRole('button', { name: 'Invia' }).click()
  const answer = window.getByRole('article').last()
  await expect(answer.getByText('Puoi farlo online.')).toBeVisible()
  await answer.getByRole('button', { name: 'Ricordamelo' }).click()
  const card = answer.getByRole('region', { name: 'Ricordamelo' })
  await expect(card.getByLabel('Cosa ricordare')).toHaveValue(
    `Il bollo della Panda si paga entro il 31 gennaio ${year}`
  )
  await expect(card.getByLabel('Per quale giorno')).toHaveValue(`${year}-01-31`)
  await card.getByLabel('Cosa ricordare').fill('Bollo della Panda')
  await expect(card.getByText(/«Bollo della Panda», il /)).toBeVisible()
  if (process.env.SHOT) await answer.screenshot({ path: `${process.env.SHOT}/remind.png` })

  if (calendar) {
    expect(calendar.added()).toEqual([])
    await card.getByRole('button', { name: 'Aggiungi' }).click()
    await expect(card.getByText('Aggiunto ai Promemoria.')).toBeVisible()
    expect(calendar.added()[0].slice(0, 2)).toEqual(['remind', 'Bollo della Panda'])
  }

  // From the phone it is in «Altro», and without the access code nothing is written.
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const there = phone.getByRole('article').last()
    await there.getByRole('button', { name: 'Altro' }).tap()
    await phone.getByRole('menuitem', { name: 'Ricordamelo' }).tap()
    await there.getByRole('button', { name: 'Aggiungi' }).tap()
    await expect(there.getByRole('alert')).toBeVisible()
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/remind-phone.png` })
    if (calendar) expect(calendar.added()).toHaveLength(1)

    // With a computer that has no Reminders the phone says it before the click: a file will open there.
    const before = await app.evaluate(() => {
      const { platform } = process
      Object.defineProperty(process, 'platform', { value: 'win32' })
      return platform
    })
    await phone.reload()
    await there.getByRole('button', { name: 'Altro' }).tap()
    await phone.getByRole('menuitem', { name: 'Ricordamelo' }).tap()
    await expect(there.getByText('Si apre un file da aggiungere al calendario')).toBeVisible()
    await app.evaluate((_, platform) => Object.defineProperty(process, 'platform', { value: platform }), before)
  } finally {
    await browser.close()
  }
})
