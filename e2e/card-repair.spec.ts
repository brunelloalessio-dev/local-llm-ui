import { expect, test } from './app'

test('a recipe in the wrong shape is asked again and drawn as a card', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  ollama.replies.push('Ecco.\n```ricetta\nper 4: 50 g di basilico e pinoli\n```')
  ollama.chores.push(JSON.stringify({ titolo: 'Pesto', persone: 4, ingredienti: ['50 g di basilico'], passi: [] }))
  await window.locator('#messaggio').fill('La ricetta del pesto')
  await window.keyboard.press('Enter')
  await expect(window.getByRole('heading', { name: 'Pesto' })).toBeVisible()
  await expect(window.getByText('basilico e pinoli')).toHaveCount(0)
})
