// An automation whose time passed with the computer off: the history says so, and it can be made now.
import { devices, webkit } from '@playwright/test'
import { expect, openEntry, skipNews, test } from './app'
import { FAKE_MODEL, FAKE_REPLY } from './fakeOllama'

const HOUR = 3_600_000
// ! In force from later on: across eight or nine o'clock none must start by itself during a test.
const LATER = Date.now() + HOUR

test.use({
  extra: {
    automations: [
      {
        id: 'rassegna',
        nome: 'Rassegna',
        richiesta: 'Le notizie di oggi',
        ora: '08:00',
        giorni: [0, 1, 2, 3, 4, 5, 6],
        quadernoId: 'personale',
        model: FAKE_MODEL,
        webSearch: false,
        mode: 'chat',
        dal: LATER,
        attiva: true,
        log: [
          { at: Date.now() - 50 * HOUR, durationMs: 4000, failed: false, preview: 'Ieri l’altro' },
          { at: Date.now() - 26 * HOUR, durationMs: 0, failed: false, preview: '', missed: 'off' }
        ]
      }
    ]
  }
})

test('a missed run is written in the history and made now with a click', async ({ fioca }) => {
  const { window } = fioca
  await openEntry(window, 'Automazioni')
  const sheet = window.getByRole('dialog')
  await sheet.getByRole('button', { name: /08:00 Rassegna/ }).click()
  const history = sheet.getByRole('region', { name: 'Cronologia' })
  await expect(history.getByRole('listitem')).toHaveCount(2)
  await expect(history.getByRole('listitem').first()).toContainText('saltata: il computer era spento o in stop')
  await expect(sheet.getByText(/^Saltata .*: il computer era spento o in stop\./)).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/missed.png` })
  await history.getByRole('button', { name: 'Falla ora' }).click()
  // It opens the chat being written; afterwards there is nothing left to offer.
  await expect(window.getByText(FAKE_REPLY).last()).toBeVisible()
  await openEntry(window, 'Automazioni')
  await sheet.getByRole('button', { name: /08:00 Rassegna/ }).click()
  await expect(history.getByRole('listitem')).toHaveCount(3)
  await expect(history.getByRole('button', { name: 'Falla ora' })).toHaveCount(0)
})

test.describe('the groups', () => {
  const daily = { giorni: [0, 1, 2, 3, 4, 5, 6], quadernoId: 'personale', webSearch: false, mode: 'chat' }
  const chat = { id: 'offerte-oggi', title: 'Offerte', question: 'Le offerte', daysAgo: 0 }
  const run = { at: Date.now() - HOUR, durationMs: 4000, failed: false, preview: 'Va bene.', chatId: chat.id }
  test.use({
    extra: {
      chats: [{ ...chat, fields: { automatic: true, automationId: 'offerte' } }],
      automations: [
        { ...daily, id: 'spesa', nome: 'Spesa', richiesta: 'La spesa', ora: '09:00', dal: LATER, attiva: true },
        { ...daily, id: 'vecchia', nome: 'Vecchia', richiesta: 'Una volta', ora: '10:00', dal: 0, attiva: false },
        {
          ...daily,
          id: 'offerte',
          nome: 'Offerte',
          richiesta: 'Le offerte',
          ora: '08:00',
          dal: LATER,
          attiva: true,
          unseen: true,
          log: [run]
        }
      ]
    }
  })

  test('what waits is on top until it is opened, and the finished ones are folded', async ({ fioca }) => {
    const { window } = fioca
    await openEntry(window, 'Automazioni')
    const sheet = window.getByRole('dialog')
    const waiting = sheet.getByRole('region', { name: 'Da guardare' })
    await expect(waiting.getByRole('button', { name: /08:00 Offerte/ })).toBeVisible()
    await expect(sheet.getByRole('region', { name: 'In corso' }).getByText('Spesa')).toBeVisible()
    await expect(sheet.getByText('Vecchia')).toBeHidden()
    await sheet.getByText('Finite').click()
    await expect(sheet.getByText('Vecchia')).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/automation-groups.png` })
    await waiting.getByRole('button', { name: 'Apri', exact: true }).click()
    await expect(sheet).toBeHidden()
    await expect(window.getByText('Le offerte').last()).toBeVisible()
    await openEntry(window, 'Automazioni')
    await expect(sheet.getByRole('region', { name: 'In corso' }).getByText('Offerte')).toBeVisible()
    await expect(waiting).toHaveCount(0)
  })
})

test.describe('how many wait', () => {
  const daily = { giorni: [0, 1, 2, 3, 4, 5, 6], quadernoId: 'personale', webSearch: false, mode: 'chat' }
  const waiting = { ...daily, richiesta: 'x', dal: LATER, attiva: true, unseen: true }
  const run = { at: Date.now() - HOUR, durationMs: 4000, failed: false, preview: '' }
  test.use({
    extra: {
      automations: [
        { ...waiting, id: 'uno', nome: 'Rassegna', ora: '08:00', log: [{ ...run, durationMs: 0, missed: 'off' }] },
        { ...waiting, id: 'due', nome: 'Offerte', ora: '09:00', log: [{ ...run, failed: true }] },
        {
          ...waiting,
          id: 'pronta-mattino',
          nome: 'Il foglio del mattino',
          ora: '07:00',
          log: [{ ...run, durationMs: 0, missed: 'off' }]
        },
        { ...waiting, id: 'tre', nome: 'Spesa', ora: '10:00', unseen: undefined }
      ]
    }
  })

  test('the number is beside the entry, here and on the phone, until all are marked as seen', async ({ fioca }) => {
    const { window, address } = fioca
    const more = window.getByRole('button', { name: 'Altro Automazioni 3' })
    await expect(more).toBeVisible()
    await more.click()
    await expect(window.getByRole('menuitem', { name: 'Automazioni 3' })).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/automation-count.png` })
    await window.keyboard.press('Escape')

    // The morning sheet says which ones did not make it, and opens the list.
    await window.getByRole('button', { name: 'Stamattina' }).click()
    const sheet = window.getByRole('dialog').first()
    const mine = sheet.getByRole('region', { name: 'Aspetta te' })
    await expect(mine.getByText(/^Saltata: Rassegna, /)).toBeVisible()
    await expect(mine.getByText(/^Non riuscita: Offerte, /)).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/morning-stopped.png` })
    await mine.getByRole('button', { name: 'Automazioni' }).first().click()
    await expect(sheet.getByRole('heading', { name: 'Automazioni' })).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/all-seen.png` })
    await window.keyboard.press('Escape')

    const browser = await webkit.launch()
    try {
      const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
      await skipNews(phone)
      await phone.goto(address)
      await phone.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
      const there = phone.getByRole('button', { name: /^Altro/ }).first()
      await expect(there).toHaveAccessibleName('Altro Automazioni 3')
      await openEntry(phone, 'Automazioni')
      if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/all-seen-phone.png` })
      // The morning sheet opens only on the computer: refused here, it still waits.
      const missed = phone.getByRole('region', { name: 'Da guardare' }).getByRole('listitem')
      await missed.filter({ hasText: 'Il foglio del mattino' }).getByRole('button', { name: 'Falla ora' }).tap()
      await expect(phone.getByText(/si apre nella finestra di Fioca sul computer/)).toBeVisible()
      await expect(missed).toHaveCount(3)
      await phone.getByRole('button', { name: 'Segna tutte come viste' }).tap()
      await expect(phone.getByRole('region', { name: 'Da guardare' })).toHaveCount(0)
      await expect(phone.getByRole('region', { name: 'In corso' }).getByRole('listitem')).toHaveCount(4)
    } finally {
      await browser.close()
    }
    // Marked on the phone, the window knows by itself.
    await expect(window.getByRole('button', { name: 'Altro', exact: true }).first()).toBeVisible()
    await expect(more).toHaveCount(0)
  })
})
