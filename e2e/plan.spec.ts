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

test('with «Piano» on, nothing runs until «Vai»', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.getByRole('button', { name: 'Piano prima' }).click()
  await expect(window.getByRole('button', { name: 'Piano prima' })).toHaveAttribute('aria-pressed', 'true')

  ollama.replies.push({ tool: 'scrivi_piano', args: { passi: ['Faccio il totale', 'Calcolo l’IVA'] } })
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill('Somma le due spese e calcola l’IVA')
  await box.press('Enter')
  await expect(window.getByText('Faccio così:')).toBeVisible()
  expect(ollama.replies).toHaveLength(0)

  ollama.replies.push({ tool: 'passo_fatto', args: { numero: 1 } }, 'Totale fatto.')
  await window.getByRole('button', { name: 'Vai', exact: true }).click()
  await expect(window.getByText('Totale fatto.', { exact: true })).toBeVisible()
  await expect(window.getByRole('button', { name: 'Vai', exact: true })).toBeHidden()
  await expect(window.getByRole('region', { name: 'Il piano' }).last().getByText(', fatto')).toHaveCount(2)
})

test('after «Vai», editing the message does not run the plan', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.getByRole('button', { name: 'Piano prima' }).click()
  ollama.replies.push({ tool: 'scrivi_piano', args: { passi: ['Uno', 'Due'] } })
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill('Fai due cose')
  await box.press('Enter')
  await expect(window.getByText('Faccio così:')).toBeVisible()
  ollama.replies.push({ tool: 'scrivi_piano', args: { passi: ['Terzo', 'Quarto'] } })
  await box.fill('Anzi, fanne altre due')
  await box.press('Enter')
  await expect(window.getByText('Terzo', { exact: true })).toBeVisible()
  await expect(window.getByRole('button', { name: 'Vai', exact: true })).toHaveCount(1)
})
