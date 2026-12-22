// A diagram in an answer is drawn as a picture, and the source is one tap away.
import { expect, test } from './app'

test('a mermaid block becomes a diagram, with the code behind a button', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push('Ecco lo schema:\n\n```mermaid\nflowchart LR\n  A[Domanda] --> B[Risposta]\n```\n')
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill('Disegna un flusso')
  await box.press('Enter')
  await expect(window.getByText('diagramma', { exact: true })).toBeVisible({ timeout: 20_000 })
  await expect(window.locator('.markdown svg')).toBeVisible()
  // The colours follow the page, also when the theme changes with the diagram on the screen.
  const boxColour = () =>
    window
      .locator('.markdown svg .node rect')
      .first()
      .evaluate((box) => Number(/\d+/.exec(getComputedStyle(box).fill)?.[0]))
  expect(await boxColour()).toBeLessThan(80)
  await window.evaluate(() => document.documentElement.classList.add('light'))
  await expect.poll(boxColour).toBeGreaterThan(200)
  await window.getByRole('button', { name: 'codice', exact: true }).click()
  await expect(window.getByText('flowchart LR')).toBeVisible()
})

test('a diagram that cannot be drawn stays as code', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push('Prova:\n\n```mermaid\nquesto non è un diagramma\n```\n')
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill('Disegna male')
  await box.press('Enter')
  await expect(window.getByText('questo non è un diagramma')).toBeVisible({ timeout: 20_000 })
  await expect(window.locator('.markdown svg')).toHaveCount(0)
})
