// «Scarica un modello» from the model menu: the suggested models, a download with its progress, and
// the model in the menu after, without changing the model of new chats.
import { expect, test } from './app'

test('a model downloads from the menu and can be used in the chat at once', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Modello' }).click()
  await window.getByRole('menuitem', { name: 'Scarica un modello…' }).click()
  const sheet = window.getByRole('dialog', { name: 'Scarica un modello' })
  await expect(sheet.getByText('gemma4:e2b-it-qat')).toBeVisible()
  await expect(sheet.getByText('Per leggere e scrivere codice', { exact: false })).toBeVisible()
  // A name that Ollama would refuse is stopped here.
  await sheet.getByLabel('Oppure il nome di un altro modello di Ollama').fill('nome con spazi')
  await sheet.getByRole('button', { name: 'Scarica' }).last().click()
  await expect(sheet.getByText('Il nome non va bene', { exact: false })).toBeVisible()
  await sheet.getByLabel('Oppure il nome di un altro modello di Ollama').fill('piccolo:1b')
  await sheet.getByRole('button', { name: 'Scarica' }).last().click()
  await expect(sheet.getByText('«piccolo:1b» è pronto', { exact: false })).toBeVisible()
  await sheet.getByRole('button', { name: 'Usalo in questa chat' }).click()
  await expect(window.getByRole('button', { name: 'Modello' })).toContainText('Piccolo')
})
