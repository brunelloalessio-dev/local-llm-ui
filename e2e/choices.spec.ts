// The choices of the composer: mode, model, web search, reasoning and the new line.
import { expect, test } from './app'
import { FAKE_REPLY, OTHER_MODEL } from './fakeOllama'

test('mode and model are chosen from their menus', async ({ fioca }) => {
  const { window, ollama } = fioca
  const mode = window.getByRole('button', { name: 'Modalità' })
  const model = window.getByRole('button', { name: 'Modello' })
  const web = window.getByRole('button', { name: 'Ricerca web' })
  const think = window.getByRole('button', { name: 'Ragionamento' })
  await expect(window.locator('#messaggio')).toBeEnabled()
  await expect(mode).toHaveText('Chat')
  await expect(model).toHaveText('Finto')
  await expect(web).toHaveAttribute('aria-pressed', 'false')

  // Every mode but plain chat turns the web search on.
  await mode.click()
  await window.getByRole('menuitem', { name: 'Recap' }).click()
  await expect(mode).toHaveText('Recap')
  await expect(web).toHaveAttribute('aria-pressed', 'true')
  await web.click()
  await expect(web).toHaveAttribute('aria-pressed', 'false')

  await model.click()
  await window.getByRole('menuitem', { name: OTHER_MODEL }).click()
  await expect(model).toHaveText('Altro')

  const before = await think.getAttribute('aria-pressed')
  await think.click()
  await expect(think).not.toHaveAttribute('aria-pressed', before ?? '')
  const reasons = before !== 'true'

  // Reloading shows what was saved, not what was left on screen.
  await window.reload()
  await expect(mode).toHaveText('Recap')
  await expect(model).toHaveText('Altro')
  await expect(think).toHaveAttribute('aria-pressed', String(reasons))

  const box = window.locator('#messaggio')
  await box.fill('Prima riga')
  await box.press('Shift+Enter')
  await box.pressSequentially('seconda')
  await expect(box).toHaveValue('Prima riga\nseconda')
  await box.press('Enter')
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()
  expect(ollama.asked.at(-1)).toMatchObject({ model: OTHER_MODEL, think: reasons })
})
