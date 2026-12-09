// An automation written in the chat: the model proposes it, a card asks, and only «Crea» makes it.
import type { Page } from '@playwright/test'
import { expect, test } from './app'
import { FAKE_MODEL } from './fakeOllama'

const ASK = 'Ogni mattina alle 8 dammi le notizie'

/**
 * Sends a message from the box.
 *
 * @param window Window of the app.
 * @param text What to write.
 */
async function ask(window: Page, text: string) {
  await window.locator('#messaggio').fill(text)
  await window.locator('#messaggio').press('Enter')
}

test('the card under the answer creates nothing until «Crea» is pressed', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.evaluate((model) => (globalThis as any).lume.saveSettings({ defaultModel: model }), FAKE_MODEL)
  await window.reload()
  ollama.replies.push(
    {
      tool: 'proponi_automazione',
      args: { richiesta: 'Dimmi le notizie di oggi.', ora: '08:00', nome: 'Notizie del mattino' }
    },
    'Ti ho preparato una proposta: confermala qui sotto.'
  )
  await ask(window, ASK)
  await expect(window.getByText('Ti ho preparato una proposta')).toBeVisible()
  const card = window.getByText('Ti propongo questa automazione')
  await expect(card).toBeVisible()
  await expect(window.getByText('Notizie del mattino')).toBeVisible()
  // The model was told the tool exists, and that it only proposes.
  expect(ollama.systems.at(-1)).toContain('proponi_automazione')

  // Nothing yet in the automations.
  await window.getByRole('button', { name: 'Automazioni' }).click()
  await expect(window.getByRole('dialog').getByText('Notizie del mattino')).toBeHidden()
  await window.keyboard.press('Escape')

  await window.getByRole('button', { name: 'Crea', exact: true }).click()
  await expect(window.getByText('Automazione creata e accesa.')).toBeVisible()
  await window.getByRole('button', { name: 'Automazioni' }).click()
  await expect(window.getByRole('dialog').getByRole('button', { name: /08:00 Notizie del mattino/ })).toBeVisible()
})

test('«Cambia» opens the proposal in the automations, «No» drops it', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.evaluate((model) => (globalThis as any).lume.saveSettings({ defaultModel: model }), FAKE_MODEL)
  await window.reload()
  ollama.replies.push(
    { tool: 'proponi_automazione', args: { richiesta: 'Il meteo.', ora: '7:05', nome: 'Meteo' } },
    'Eccola.'
  )
  await ask(window, 'Ogni giorno alle 7 e 5 il meteo')
  await window.getByRole('button', { name: 'Cambia' }).click()
  const sheet = window.getByRole('dialog')
  await expect(sheet.getByLabel('A che ora')).toHaveValue('07:05')
  await expect(sheet.getByRole('textbox', { name: 'Nome' })).toHaveValue('Meteo')
  await window.keyboard.press('Escape')
  await expect(window.getByText('Aperta in Automazioni per cambiarla.')).toBeVisible()

  ollama.replies.push({ tool: 'proponi_automazione', args: { richiesta: 'Altro.', ora: '09:00' } }, 'Ancora una.')
  await ask(window, 'Ogni giorno alle 9 altro')
  await window.getByRole('button', { name: 'No', exact: true }).click()
  await expect(window.getByText('Proposta scartata.')).toBeVisible()
})
