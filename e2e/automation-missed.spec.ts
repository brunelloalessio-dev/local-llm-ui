// An automation whose time passed with the computer off: the history says so, and it can be made now.
import { expect, test } from './app'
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
  await window.getByRole('button', { name: 'Automazioni' }).click()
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
  await window.getByRole('button', { name: 'Automazioni' }).click()
  await sheet.getByRole('button', { name: /08:00 Rassegna/ }).click()
  await expect(history.getByRole('listitem')).toHaveCount(3)
  await expect(history.getByRole('button', { name: 'Falla ora' })).toHaveCount(0)
})
