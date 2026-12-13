// «Continua»: an answer cut short by Stop or by the limit of rounds can be carried on.
import { expect, test } from './app'

test('after Stop, «Continua» sends the message that goes on', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.hold('Di giorno il faro')
  const box = window.locator('#messaggio')
  await box.fill('E di giorno?')
  await box.press('Enter')
  await expect(window.getByText('Di giorno il faro')).toBeVisible()
  await window.getByRole('button', { name: 'Interrompi' }).click()
  await expect(window.getByText('Fermata.')).toBeVisible()

  ollama.replies.push('si riconosce dai colori.')
  await window.getByRole('button', { name: 'Continua', exact: true }).click()
  await expect(window.getByText('si riconosce dai colori.')).toBeVisible()
  await expect(window.getByText('Fermata.')).toBeHidden()
  // The half answer is part of what the model reads.
  expect(ollama.contexts.at(-1)).toContain('Di giorno il faro')
})

test('at the limit of rounds the plan stays unfinished and is taken up again', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push({ tool: 'scrivi_piano', args: { passi: ['Uno', 'Due'] } })
  ollama.replies.push({ tool: 'passo_fatto', args: { numero: 1 } })
  // Eight rounds in all, each asking for a tool: no text ever arrives.
  for (let round = 3; round <= 8; round += 1) ollama.replies.push({ tool: 'passo_fatto', args: { numero: 1 } })
  const box = window.locator('#messaggio')
  await box.fill('Fai due cose')
  await box.press('Enter')
  await expect(window.getByText('Arrivata al limite dei passi.')).toBeVisible()
  await expect(window.getByRole('region', { name: 'Il piano' }).getByText(', fatto')).toHaveCount(1)

  ollama.replies.push({ tool: 'passo_fatto', args: { numero: 2 } }, 'Finito.')
  await window.getByRole('button', { name: 'Continua', exact: true }).click()
  await expect(window.getByText('Finito.', { exact: true })).toBeVisible()
  await expect(window.getByRole('region', { name: 'Il piano' }).last().getByText(', fatto')).toHaveCount(2)
  expect(ollama.contexts.at(-1)).toContain('Passi: 1. Uno (fatto); 2. Due')
})

test('«Continua da qui» opens the new chat with its summary on top', async ({ fioca }) => {
  const { window, ollama } = fioca
  // Offered only when there is something before the answer: a second exchange first.
  ollama.replies.push('Di notte la luce si vede da lontano.')
  const box = window.locator('#messaggio')
  await box.fill('E di notte?')
  await box.press('Enter')
  await expect(window.getByText('Di notte la luce si vede da lontano.')).toBeVisible()
  ollama.replies.push('Riassunto: si parla di come funziona un faro e della sua lente.')
  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByRole('menuitem', { name: 'Questa chat' }).click()
  await window.getByRole('menuitem', { name: 'Continua da qui con un riassunto' }).click()
  await expect(window.getByText('Apri la chat originale')).toBeVisible()
})
