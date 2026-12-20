// «Chiedi a margine»: a question about one answer opens a temporary chat and leaves the original alone.
import { expect, SEEDED_TITLE, test } from './app'

test('asking on the side opens a temporary chat, and the original keeps its messages', async ({ fioca }) => {
  const { window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByRole('menuitem', { name: 'Questa chat' }).click()
  await window.getByRole('menuitem', { name: 'Chiedi a margine' }).click()
  await expect(window.getByText(`Continua da «${SEEDED_TITLE}»`)).toBeVisible()
  ollama.replies.push('Una lente piega i raggi.')
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill('Che vuol dire lente?')
  await box.press('Enter')
  await expect(window.getByText('Una lente piega i raggi.')).toBeVisible()
  // The model got the quoted answer as context.
  expect(ollama.contexts.at(-1)).toContain('Una lente raccoglie la luce')
  // Back in the original, the side question is not there.
  await window.getByRole('button', { name: 'Apri la chat originale' }).click()
  await expect(window.getByText('Che vuol dire lente?')).toHaveCount(0)
  await expect(window.getByText('Una lente raccoglie la luce').first()).toBeVisible()
})
