// «Chiedi a margine»: a question about one answer opens a temporary chat and leaves the original alone.
import { expect, SEEDED_TITLE, test } from './app'

test('on a narrow window asking on the side opens a temporary chat, and the original keeps its messages', async ({
  fioca
}) => {
  const { window, ollama } = fioca
  await window.setViewportSize({ width: 700, height: 760 })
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

test('on a wide window the question goes in a panel beside the chat, which stays as it was', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.setViewportSize({ width: 1200, height: 800 })
  await expect(window.locator('#messaggio')).toBeEnabled()
  const before = await window.locator('.msg-in').count()
  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByRole('menuitem', { name: 'Questa chat' }).click()
  await window.getByRole('menuitem', { name: 'Chiedi a margine' }).click()
  const panel = window.getByRole('complementary', { name: 'A margine' })
  await expect(panel).toBeVisible()
  // The answer is quoted, and the open chat is still the original one.
  await expect(panel.getByText('Una lente raccoglie la luce')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Apri la chat originale' })).toHaveCount(0)
  ollama.replies.push('Una lente piega i raggi.')
  const box = panel.getByRole('textbox', { name: 'Domanda a margine' })
  await box.fill('Che vuol dire lente?')
  await box.press('Enter')
  await expect(panel.getByText('Una lente piega i raggi.')).toBeVisible()
  // The model got the quoted answer as context.
  expect(ollama.contexts.at(-1)).toContain('Una lente raccoglie la luce')
  // The open chat did not take the question: it is only in the panel.
  await expect(window.getByText('Che vuol dire lente?')).toHaveCount(1)
  await expect(window.locator('.msg-in')).toHaveCount(before)
  // A message in the open chat leaves the panel as it is, and the panel can still ask.
  ollama.replies.push('Il faro guida le navi.')
  await window.locator('#messaggio').fill('E il faro?')
  await window.locator('#messaggio').press('Enter')
  await expect(window.getByText('Il faro guida le navi.')).toBeVisible()
  const afterMain = await window.locator('.msg-in').count()
  await expect(panel.getByText('Una lente piega i raggi.')).toBeVisible()
  ollama.replies.push('Sì, è una lente.')
  await box.fill('Davvero?')
  await box.press('Enter')
  await expect(panel.getByText('Sì, è una lente.')).toBeVisible()
  await panel.getByRole('button', { name: 'Chiudi' }).click()
  await expect(panel).toHaveCount(0)
  await expect(window.getByText('Che vuol dire lente?')).toHaveCount(0)
  await expect(window.locator('.msg-in')).toHaveCount(afterMain)
  // The title of the chat is the one it had.
  await expect(window.getByText(SEEDED_TITLE).first()).toBeVisible()
})
