// The day and time of a proposed event, picked on its card. Nothing is ever written to the Calendar here: the
// switch is off, and «Aggiungi» only says so.
import { expect, test } from './app'

test.use({
  extra: {
    chats: [
      {
        id: 'dentista',
        title: 'Dentista',
        question: 'Metti il dentista',
        daysAgo: 0,
        answer: {
          calendarEvent: {
            proposal: {
              title: 'Dentista',
              start: '2026-12-23 15:00',
              end: '2026-12-23 16:00',
              allDay: false,
              alert: 15
            },
            state: 'proposed',
            overlaps: [{ title: 'Riunione', from: '15:30', to: '16:30' }]
          }
        }
      }
    ]
  }
})

test('a day and new times are picked on the card, and all day takes the times away', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('listitem').filter({ hasText: 'Dentista' }).first().click()
  const when = window.getByRole('button', { name: /^Quando: / })
  await expect(when).toHaveText('mer 23 dic · 15:00–16:00')
  await expect(window.getByRole('note')).toContainText('Riunione')
  await when.click()
  await window.getByRole('button', { name: /lunedì 28 dicembre/ }).click()
  await expect(when).toHaveText('lun 28 dic · 15:00–16:00')
  // What it overlapped was at another time.
  await expect(window.getByRole('note')).toHaveCount(0)
  await window.getByLabel('Dalle').fill('23:00')
  await window.getByLabel('alle', { exact: true }).fill('00:30')
  await expect(window.getByText('del giorno dopo', { exact: true })).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/event-date.png` })
  await window.getByRole('checkbox', { name: 'Tutto il giorno' }).check()
  await expect(when).toHaveText('lun 28 dic · tutto il giorno')
  await expect(window.getByRole('button', { name: 'Avviso: Nessun avviso' })).toBeVisible()
  await window.getByRole('button', { name: 'Vai al mese successivo' }).click()
  await window.getByRole('button', { name: /venerdì 1 gennaio/ }).click()
  await expect(when).toHaveText('ven 1 gen · tutto il giorno')
  await window.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await expect(window.getByText('Aggiungere eventi al Calendario è spento nelle Impostazioni.')).toBeVisible()
})
