// A question with buttons: the model asks a missing fact with choices, a tap sends the choice as a message.
import { expect, test } from './app'

test('the reply stops on the question, and a tap sends the choice as the next message', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push({
    tool: 'chiedi_scelta',
    args: { domanda: 'Quale abbonamento?', scelte: ['Palestra', 'Telefono'] }
  })
  ollama.replies.push('Ecco la mail per disdire la palestra.')
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Scrivimi una mail per disdire l’abbonamento')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('Quale abbonamento?')).toBeVisible()
  // The model was asked once: the reply stopped on the card instead of answering in the person's place.
  expect(ollama.questions).toHaveLength(1)
  await window.getByRole('button', { name: 'Palestra' }).click()
  await expect(window.getByText('Ecco la mail per disdire la palestra.')).toBeVisible()
  // The choice reached the model as the person's message, right after the question it answers.
  expect(ollama.questions.at(-1)).toContain('Palestra')
  expect(ollama.contexts.at(-1)).toContain('Quale abbonamento? (Palestra / Telefono)')
  // Answered: the question stays, the buttons go.
  await expect(window.getByText('Quale abbonamento?')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Telefono' })).toHaveCount(0)
  await expect(window.getByText('Hai scelto: Palestra')).toBeVisible()
})
