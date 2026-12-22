// A recipe: the amounts follow the people, a time starts a timer, and the ingredients go into the list.
import { expect, test } from './app'

test('a recipe is made for more people, timed, and put in the shopping list', async ({ fioca }) => {
  const { window, ollama } = fioca
  const recipe = {
    titolo: 'Risotto alla zucca',
    persone: 4,
    ingredienti: ['320 g di riso Carnaroli', '1/2 cipolla', '1,2 l di brodo', 'Sale q.b.'],
    passi: ['Rosola la zucca 10 minuti', 'Tosta il riso, poi cuoci 18 minuti']
  }
  ollama.replies.push(`Eccola.\n\n\`\`\`ricetta\n${JSON.stringify(recipe)}\n\`\`\``)
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Un risotto?')
  await window.getByRole('button', { name: 'Invia' }).click()
  const card = window.getByRole('region', { name: 'Risotto alla zucca' })
  const row = (name: string) => card.getByRole('listitem').filter({ hasText: name })
  await expect(row('riso Carnaroli')).toContainText('320 g')
  await card.getByRole('button', { name: 'Più persone' }).click()
  await card.getByRole('button', { name: 'Più persone' }).click()
  await expect(card.getByText('6 persone')).toBeVisible()
  await expect(row('riso Carnaroli')).toContainText('480 g')
  await expect(row('brodo')).toContainText('1,8 l')
  await expect(row('cipolla')).toContainText('¾')
  await expect(row('Sale')).toContainText('q.b.')
  if (process.env.SHOT) {
    await window.mouse.move(0, 0)
    await window.screenshot({ path: `${process.env.SHOT}/recipe.png` })
  }
  await card.getByRole('button', { name: 'Metti in lista' }).click()
  await expect(card.getByRole('button', { name: 'Nella lista «Spesa»' })).toBeDisabled()
  await card.getByRole('button', { name: 'Avvia un timer di 18 minuti' }).click()
  await expect(card.getByText('mancano 18 min')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Annulla', exact: true })).toBeVisible()
  await window.getByRole('button', { name: 'Liste', exact: true }).click()
  await expect(window.getByRole('dialog').getByText('riso Carnaroli, 480 g')).toBeVisible()
})
