// «Do it all»: one card, a tick for each thing, one click; what fails is tried again alone.
import { expect, test } from './app'

// Off on every system: a test must not write in a Calendar nor open a file.
test.use({ extra: { settings: { calendarWriteOn: false } } })

const PREPARED = JSON.stringify({
  titolo: 'Festa di Luca',
  evento: { titolo: 'Festa di Luca', quando: 'domani', dalle: '16:00', alle: '19:00', luogo: 'casa' },
  promemoria: [{ cosa: 'gonfiare i palloncini', giorni_prima: 0, ora: '14:00' }],
  liste: [{ lista: 'Festa di Luca', cose: ['torta', 'candeline', 'bibite'] }],
  messaggio: 'Ciao! Domani alle 16 festeggiamo Luca.'
})

test('the ticked things are done with one click, and nothing before it', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.setViewportSize({ width: 1000, height: 1000 })
  ollama.chores.push(PREPARED)
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Organizza la festa di Luca domani dalle 16 alle 19 a casa')
  await window.getByRole('button', { name: 'Invia' }).click()
  const card = window.locator('.answer-card')
  await expect(card.getByText('4 di 4')).toBeVisible()
  const lists = () => window.evaluate(async () => (await (globalThis as any).lume.getState()).lists ?? [])
  expect(await lists()).toEqual([])
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/bundle.png` })

  // One out, one corrected on its row.
  await card.getByRole('checkbox', { name: /gonfiare i palloncini/ }).uncheck()
  await card.getByRole('button', { name: 'Correggi: Lista: Festa di Luca' }).click()
  await card.getByRole('textbox', { name: 'Una cosa per riga' }).fill('torta\nfestoni')
  await expect(card.getByText('torta, festoni')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/bundle-open.png` })
  // The Calendar is off in this copy: the event stays, with the reason, and the rest is done.
  await card.getByRole('button', { name: 'Fai queste 3' }).click()
  await expect(card.getByText('2 fatte, 1 no')).toBeVisible()
  await expect(card.getByText(/gonfiare i palloncini/)).toHaveCount(0)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/bundle-done.png` })
  const items = async () => (await lists()).map((list: any) => [list.name, list.items.map((item: any) => item.text)])
  expect(await items()).toEqual([['Festa di Luca', ['torta', 'festoni']]])
  await card.getByRole('button', { name: 'Riprova quella rimasta' }).click()
  await expect(card.getByText('2 fatte, 1 no')).toBeVisible()
  expect(await items()).toEqual([['Festa di Luca', ['torta', 'festoni']]])

  // Redone, the card stays with what was done, and the model is not asked again.
  await window.getByRole('button', { name: 'Rifai', exact: true }).click()
  await expect(card.getByText('2 fatte, 1 no')).toBeVisible()
  await expect(card).toHaveCount(1)
  expect(await items()).toEqual([['Festa di Luca', ['torta', 'festoni']]])
})
