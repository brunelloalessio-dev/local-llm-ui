// An automation whose time passed with the computer off: the history says so, and it can be made now.
import { expect, openEntry, test } from './app'
import { FAKE_MODEL, FAKE_REPLY } from './fakeOllama'

const HOUR = 3_600_000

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
        // In force from now: nothing starts by itself during the test.
        dal: Date.now(),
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
        { ...daily, id: 'spesa', nome: 'Spesa', richiesta: 'La spesa', ora: '09:00', dal: Date.now(), attiva: true },
        { ...daily, id: 'vecchia', nome: 'Vecchia', richiesta: 'Una volta', ora: '10:00', dal: 0, attiva: false },
        {
          ...daily,
          id: 'offerte',
          nome: 'Offerte',
          richiesta: 'Le offerte',
          ora: '08:00',
          dal: Date.now(),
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
