// The real model with a made-up Calendar: more events at once, days said in words, an hour already taken.
import { expect, test } from '../app'
import { fakeCalendar } from './fakeCalendar'
import { ask, newChat, realSettings } from './real'

test.skip(process.platform !== 'darwin', 'the helper of the Calendar is only on the Mac')
test.use({ extra: { settings: realSettings() } })

/** The next `weekday` after today. */
function nextDate(weekday: number): Date {
  const day = new Date()
  day.setDate(day.getDate() + ((weekday - day.getDay() + 7) % 7 || 7))
  return day
}

/** The same day as the card writes it: «mar 29 dic». */
const nextDay = (weekday: number): string =>
  nextDate(weekday).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })

/** The same day as the Calendar writes it: «2026-12-29». */
const nextIso = (weekday: number): string => nextDate(weekday).toLocaleDateString('sv-SE')

test('31: two events in one request are two rows', async ({ fioca }) => {
  const { app, window } = fioca
  const calendar = await fakeCalendar(app, window)
  await newChat(window)
  await ask(window, 'Aggiungi al calendario dentista giovedì alle 10 e palestra venerdì alle 18')
  await expect(window.getByText('2 eventi da aggiungere')).toBeVisible()
  await expect(window.getByText(new RegExp(`${nextDay(4)} · 10:00`))).toBeVisible()
  await expect(window.getByText(new RegExp(`${nextDay(5)} · 18:00`))).toBeVisible()
  await window.getByRole('checkbox', { name: /palestra/i }).uncheck()
  await window.getByRole('button', { name: 'Aggiungi 1' }).click()
  await expect.poll(() => calendar.added().length).toBe(1)
  expect(calendar.added()[0].slice(0, 3)).toEqual(['create', expect.stringMatching(/dentista/i), `${nextIso(4)} 10:00`])
})

test('105: a date said in words lands on the right day', async ({ fioca }) => {
  const { app, window } = fioca
  await fakeCalendar(app, window)
  await newChat(window)
  await ask(window, 'fissami il dentista martedì prossimo alle 15')
  await expect(window.getByText(new RegExp(`${nextDay(2)} · 15:00`))).toBeVisible()
})

test('33: the card says what is already at that hour, and the model does not', async ({ fioca }) => {
  const { app, window } = fioca
  const day = nextIso(4)
  await fakeCalendar(app, window, [{ title: 'Riunione condominio', start: `${day} 10:30`, end: `${day} 11:30` }])
  await newChat(window)
  const saved = await ask(window, 'metti il dentista giovedì alle 10')
  await expect(window.getByText(/Alla stessa ora hai già .*Riunione condominio/)).toBeVisible()
  expect(saved.content).not.toMatch(/condominio/i)
})
