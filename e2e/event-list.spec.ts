// A card with more than one event: a row each, all ticked; «Non ora» drops them all. Nothing is ever
// written here: with the switch off, «Aggiungi» only says so.
import { expect, test } from './app'

/** A proposed event on the 18th of December, called `title`, at `hour`. */
const proposed = (title: string, hour: string) => ({
  proposal: { title, start: `2026-12-18T${hour}`, end: `2026-12-18T${hour.replace(':00', ':45')}`, allDay: false },
  state: 'proposed'
})

test.use({
  extra: {
    chats: [
      {
        id: 'agenda',
        title: 'Agenda',
        question: 'Metti dentista e palestra venerdì',
        daysAgo: 0,
        answer: { calendarEvent: proposed('Dentista', '10:00'), moreEvents: [proposed('Palestra', '18:00')] }
      }
    ]
  }
})

test('the rows are ticked, a tick changes the count, and «Non ora» drops them all', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('listitem').filter({ hasText: 'Agenda' }).first().click()
  await expect(window.getByText('2 eventi da aggiungere')).toBeVisible()
  await expect(window.getByText('ven 18 dic · 10:00–10:45')).toBeVisible()
  await window.getByRole('checkbox', { name: 'Aggiungi «Palestra»' }).uncheck()
  await expect(window.getByRole('button', { name: 'Aggiungi 1' })).toBeVisible()
  // The Calendar switch is off: nothing is written, and the card says why.
  await window.getByRole('button', { name: 'Aggiungi 1' }).click()
  await expect(window.getByText('Aggiungere eventi al Calendario è spento nelle Impostazioni.')).toBeVisible()
  await window.getByRole('button', { name: 'Cambia «Dentista»' }).click()
  await expect(window.getByRole('button', { name: 'Ripeti: Non si ripete' })).toBeVisible()
  await window.getByRole('button', { name: 'Non ora' }).click()
  await expect(window.getByText('Non aggiunto.')).toHaveCount(2)
})
