// The ticked plan above an answer, from the model's two calls to the finished list.
import { expect, test } from './app'

test('the steps the model writes show above the answer, ticked at the end', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(
    { tool: 'scrivi_piano', args: { passi: ['Faccio il totale', 'Calcolo l’IVA'] } },
    { tool: 'passo_fatto', args: { numero: 1 } },
    'Fatto il conto.'
  )
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill('Somma le due spese e calcola l’IVA')
  await box.press('Enter')
  await expect(window.getByText('Fatto il conto.', { exact: true })).toBeVisible()
  const plan = window.getByRole('region', { name: 'Il piano' })
  await expect(plan.getByRole('listitem')).toHaveCount(2)
  await expect(plan.getByText(', fatto')).toHaveCount(2)
})
