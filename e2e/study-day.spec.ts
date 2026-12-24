// «Carte di oggi»: the study cards of all the chats in one deck, from the window and from the phone.
import { devices, webkit } from '@playwright/test'
import { expect, openEntry, skipNews, test } from './app'

const DAY = 24 * 60 * 60 * 1000
const cards = (name: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({ question: `${name}, domanda ${i + 1}?`, answer: `Risposta ${i + 1}` }))

test.use({
  extra: {
    chats: [
      {
        id: 'storia',
        title: 'Storia moderna',
        question: 'Fammi delle schede',
        daysAgo: 3,
        // As version 3.6.0 left them: one due since yesterday, one in two days.
        answer: {
          studyCards: cards('Storia', 2),
          studyMissed: [1],
          studyDue: [
            { i: 0, step: 1, at: Date.now() + 2 * DAY },
            { i: 1, step: 0, at: Date.now() - DAY }
          ]
        }
      },
      {
        id: 'verbi',
        title: 'Verbi',
        question: 'Fammi delle schede',
        daysAgo: 1,
        answer: { studyCards: cards('Verbi', 1) }
      }
    ]
  }
})

test('one deck with what is due and what is new, answered here and from the phone', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  // Not by role: behind an open sheet the sidebar is hidden from who reads the page.
  // It is in the menu, and the row of the menu says how many wait.
  const entry = window.locator('aside button', { hasText: 'Altro' })
  await expect(entry).toHaveText(/2$/)
  await openEntry(window, 'Carte di oggi')
  const sheet = window.getByRole('dialog', { name: 'Carte di oggi' })
  // The one of the old schedule comes first; the one due in two days is not there.
  await expect(sheet.getByText('Storia, domanda 2?')).toBeVisible()
  await expect(sheet.getByText('Dalla chat «Storia moderna»')).toBeVisible()
  await sheet.getByRole('button', { name: 'Mostra la risposta' }).click()
  await expect(sheet.getByText(/Se la sapevi, torna tra \d+ giorni\./)).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/study-day.png` })
  await sheet.getByRole('button', { name: 'La sapevo' }).click()
  // The next one starts closed.
  await expect(sheet.getByText('Verbi, domanda 1?')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Mostra la risposta' })).toBeVisible()
  await expect(entry).toHaveText(/1$/)

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    await openEntry(phone, 'Carte di oggi')
    const there = phone.getByRole('dialog', { name: 'Carte di oggi' })
    await expect(there.getByText('Verbi, domanda 1?')).toBeVisible()
    await there.getByRole('button', { name: 'Mostra la risposta' }).tap()
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/study-day-phone.png` })
    await there.getByRole('button', { name: 'Da ripassare' }).tap()
    await expect(there.getByText('Fatto: ne sapevi 0 su 1.')).toBeVisible()
    // Over the missed one again: nothing is remembered, it stays for tomorrow.
    await there.getByRole('button', { name: 'Ripassa quella sbagliata' }).tap()
    await there.getByRole('button', { name: 'Mostra la risposta' }).tap()
    await expect(there.getByText(/torna tra|torna domani/)).toHaveCount(0)
    await there.getByRole('button', { name: 'La sapevo' }).tap()
    await expect(there.getByText('Fatto: ne sapevi 1 su 1.')).toBeVisible()
  } finally {
    await browser.close()
  }
  // Answered on the phone, it is gone from the count here too.
  await expect(entry).toHaveText('Altro')
  expect(ollama.questions).toHaveLength(0)
})

test('the day of the exam is set for a chat, and a line says whether today is done', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await openEntry(window, 'Carte di oggi')
  const sheet = window.getByRole('dialog', { name: 'Carte di oggi' })
  await sheet.getByRole('button', { name: 'Il giorno dell’esame' }).click()
  const when = new Date(Date.now() + 10 * DAY).toLocaleDateString('sv')
  await sheet.getByLabel('Esame di «Storia moderna»').fill(when)
  await expect(sheet.getByText(/L’esame è tra 10 giorni\. Oggi ne manca 1\./)).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/exam.png` })
  await sheet.getByLabel('Esame di «Storia moderna»').fill('')
  await expect(sheet.getByText(/L’esame è tra/)).toHaveCount(0)
})
