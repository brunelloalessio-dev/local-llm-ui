// The menu of the week with the real model: seven days in one go, and a shopping list that adds up.
import { expect, test } from '../app'
import { ask, newChat, realSettings } from './real'

test.use({ extra: { settings: realSettings() } })

test('seven days for three people, with the shopping added up', async ({ fioca }) => {
  const { window } = fioca
  await newChat(window)
  await ask(window, 'Fammi il menu della settimana per 3 persone, cucina semplice, senza pesce')
  const card = window.getByRole('region', { name: 'Menu della settimana' })
  await expect(card.getByRole('listitem')).toHaveCount(7)
  await expect(card.getByText('3 persone')).toBeVisible()
  await expect(card.getByRole('button', { name: /^domenica: .+/ })).toBeVisible()
  await card.getByRole('button', { name: 'Metti in lista' }).click()
  await window.getByRole('button', { name: 'Liste' }).click()
  const things = await window
    .getByRole('dialog')
    .getByRole('checkbox')
    .evaluateAll((boxes) => boxes.map((box) => box.closest('label')?.textContent?.trim() ?? ''))
  console.log(things.join('\n'))
  expect(things.length).toBeGreaterThan(8)
  // Each thing once, and nearly all with how much to buy.
  const names = things.map((line) => line.split(',')[0].toLowerCase())
  expect(new Set(names).size).toBe(names.length)
  expect(things.filter((line) => /\d|q\.b\./.test(line)).length).toBeGreaterThan(things.length * 0.8)
})
