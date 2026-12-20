// The free field of «Scarica un modello» guesses the size when the name says it.
import { expect, test } from './app'

test('a typed model name with a size shows an estimate', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Modello' }).click()
  await window.getByRole('menuitem', { name: 'Scarica un modello…' }).click()
  const field = window.getByLabel('Oppure il nome di un altro modello di Ollama')
  await field.fill('llama3.2')
  await expect(window.getByText(/Dal nome/)).toBeHidden()
  await field.fill('qwen3:8b')
  await expect(window.getByText(/Dal nome: circa 4,8 GB/)).toBeVisible()
})
