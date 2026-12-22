// The menu of the week: a day changed by hand, more people, and one shopping list with the amounts added up.
import { devices, webkit } from '@playwright/test'
import { expect, skipNews, test } from './app'

const DAYS = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']
const MENU = {
  persone: 3,
  giorni: DAYS.map((giorno, index) => ({
    giorno,
    piatti: [
      { piatto: `Pasta ${index + 1}`, ingredienti: ['240 g di pasta', 'sale q.b.'] },
      { piatto: `Frittata ${index + 1}`, ingredienti: ['3 uova', '1 zucchina'] }
    ]
  }))
}

test('a menu is changed by hand and its shopping goes in the list', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  ollama.replies.push(`Ecco.\n\n\`\`\`menu\n${JSON.stringify(MENU)}\n\`\`\``)
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Fammi il menu della settimana per 3')
  await window.getByRole('button', { name: 'Invia' }).click()
  const card = window.getByRole('region', { name: 'Menu della settimana' })
  await expect(card.getByRole('listitem')).toHaveCount(7)
  expect(ollama.contexts.at(-1)).toContain('blocco di codice di tipo «menu»')
  await card.getByRole('button', { name: /^martedì: Pasta 2, Frittata 2/ }).click()
  await card.getByRole('textbox', { name: 'Primo piatto del giorno' }).fill('Riso al limone')
  await card.getByRole('textbox', { name: 'Ingredienti, uno per riga: Riso al limone' }).fill('200 g di riso\n1 limone')
  // An emptied dish is not bought.
  await card.getByRole('textbox', { name: 'Piatto 2' }).fill('')
  await expect(card.getByRole('button', { name: 'martedì: Riso al limone' })).toBeVisible()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/menu.png` })
  for (let more = 0; more < 3; more += 1) await card.getByRole('button', { name: 'Più persone' }).click()
  await card.getByRole('button', { name: 'Metti in lista' }).click()
  await expect(card.getByRole('button', { name: 'Nella lista «Spesa»' })).toBeVisible()

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const there = phone.getByRole('region', { name: 'Menu della settimana' })
    await there.getByRole('button', { name: /^mercoledì/ }).tap()
    await expect(there.getByRole('textbox', { name: 'Piatto 2' })).toHaveValue('Frittata 3')
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/menu-phone.png` })
  } finally {
    await browser.close()
  }

  await window.getByRole('button', { name: 'Liste' }).click()
  const list = window.getByRole('dialog')
  // Six days of pasta and of eggs, for twice the people.
  await expect(list.getByRole('checkbox', { name: 'pasta, 2,9 kg' })).toBeVisible()
  await expect(list.getByRole('checkbox', { name: 'uova, 36' })).toBeVisible()
  await expect(list.getByRole('checkbox', { name: 'riso, 400 g' })).toBeVisible()
})
