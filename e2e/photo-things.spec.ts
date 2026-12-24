// The camera beside the plus, for what is not a paper: an exercise with its hints, a fridge, a menu in another language.
import { devices, webkit, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'
import { paperPhoto } from './model/real'

/** Photographs something with the camera button. */
async function photograph(page: Page, lines: string[]): Promise<void> {
  const picture = await paperPhoto(page, lines)
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Fotografa una carta' }).click()
  await (await chooser).setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: picture })
}

test('an exercise gives one hint at a time, checks the result, and says it only when asked', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  ollama.chores.push(
    '{"tipo":"esercizio"}',
    JSON.stringify({
      testo: 'x^2 - 5x + 6 = 0',
      tipo: 'equazione',
      espressione: 'x^2 - 5x + 6 = 0',
      risultato: 'x = 2 e x = 3',
      indizi: ['Cerca due numeri che sommati danno 5.', 'Moltiplicati danno 6.', 'Le soluzioni sono 2 e 3.']
    })
  )
  await photograph(window, ['Risolvi', 'x2 - 5x + 6 = 0'])
  const card = window.getByRole('region', { name: 'Aiutami, ma non dirmelo' })
  await expect(card.getByText('Cerca due numeri')).toBeVisible()
  await expect(card.getByText('Moltiplicati danno 6.')).toHaveCount(0)
  await card.getByRole('textbox', { name: 'Il tuo risultato' }).fill('4')
  await card.getByRole('button', { name: 'Controlla' }).click()
  await expect(card.getByText(/^Non è questo/)).toBeVisible()
  await card.getByRole('button', { name: 'Un altro indizio' }).click()
  await expect(card.getByText('Moltiplicati danno 6.')).toBeVisible()
  // The third one said the result: it was thrown away.
  await expect(card.getByText('Ultimo indizio')).toBeVisible()
  await expect(card.getByRole('button', { name: 'Un altro indizio' })).toHaveCount(0)
  await card.getByRole('textbox', { name: 'Il tuo risultato' }).fill('x = 2')
  await card.getByRole('button', { name: 'Controlla' }).click()
  await expect(card.getByText('Giusto, ma ne manca uno.')).toBeVisible()
  if (process.env.SHOT) await card.screenshot({ path: `${process.env.SHOT}/exercise.png` })
  await expect(card).not.toContainText('Risultato:')
  await card.getByRole('button', { name: 'Dimmi il risultato' }).click()
  await expect(card.getByText(/Risultato: x = 2, x = 3/)).toBeVisible()
  // What the model finds in the chat does not hold the result.
  ollama.replies.push('Va bene.')
  await window.locator('#messaggio').fill('Grazie')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('Va bene.')).toBeVisible()
  expect(ollama.contexts.at(-1)).toContain('non scrivere il risultato')
  expect(ollama.contexts.at(-1)).not.toContain('x = 3')

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    const there = phone.getByRole('region', { name: 'Aiutami, ma non dirmelo' })
    await expect(there.getByText('Cerca due numeri')).toBeVisible()
    await expect(there).not.toContainText('Risultato:')
    if (process.env.SHOT) await there.screenshot({ path: `${process.env.SHOT}/exercise-phone.png` })
  } finally {
    await browser.close()
  }
})

test('an exercise written in the message has the same card, without a photo', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.chores.push(
    JSON.stringify({
      testo: '3x + 5 = 20',
      tipo: 'equazione',
      espressione: '3x + 5 = 20',
      risultato: 'x = 5',
      indizi: ['Porta il 5 dall’altra parte.', 'Quindi x = 5.']
    })
  )
  await window.locator('#messaggio').fill('Aiutami, ma non dirmelo: 3x + 5 = 20')
  await window.getByRole('button', { name: 'Invia' }).click()
  const card = window.getByRole('region', { name: 'Aiutami, ma non dirmelo' })
  await expect(card.getByText('Porta il 5 dall’altra parte.')).toBeVisible()
  await expect(card.getByText('Quindi x = 5.')).toHaveCount(0)
  await card.getByRole('textbox', { name: 'Il tuo risultato' }).fill('5')
  await card.getByRole('button', { name: 'Controlla' }).click()
  await expect(card.getByText('Giusto!')).toBeVisible()
  // The model was asked once for the hints, and never to answer.
  expect(ollama.questions).toHaveLength(0)
})

test('a fridge gives recipes, and what is not in it goes in the list with a click', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const recipe = (titolo: string, ingredienti: string[]) => ({
    titolo,
    persone: 2,
    ingredienti,
    passi: [{ testo: 'Cuoci', minuti: 10 }]
  })
  ollama.chores.push(
    '{"tipo":"cibo"}',
    JSON.stringify({
      visti: ['uova', 'zucchine'],
      ricette: [recipe('Carbonara', ['200 g di spaghetti', '2 uova']), recipe('Frittata', ['4 uova', '1 zucchina'])]
    })
  )
  await photograph(window, ['Frigo'])
  await expect(window.getByText('Nella foto vedo: uova, zucchine.')).toBeVisible()
  await expect(window.getByText('Hai già tutto.')).toBeVisible()
  await expect(window.getByText('Nella foto non c’è: spaghetti.')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/fridge.png` })
  await window.getByRole('button', { name: 'Aggiungi', exact: true }).click()
  await window.getByRole('button', { name: 'Liste' }).click()
  await expect(window.getByRole('dialog').getByText('spaghetti')).toBeVisible()
})

test('a menu has the translation under each line', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  ollama.chores.push(
    '{"tipo":"cartello"}',
    JSON.stringify({
      lingua: 'francese',
      righe: [
        { originale: 'Soupe à l’oignon 8,50', traduzione: 'Zuppa di cipolle' },
        { originale: 'Île flottante 7,00', traduzione: 'Meringa su crema 9,00' }
      ]
    })
  )
  await photograph(window, ['Soupe', 'Ile flottante'])
  const first = window.locator('p', { hasText: 'Soupe à l’oignon 8,50' })
  await expect(first).toContainText('Zuppa di cipolle')
  await expect(window.locator('p', { hasText: 'Île flottante' })).toContainText('(numero da controllare)')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/sign.png` })
})
