// Formulas in answers: written by the model in LaTeX, drawn by KaTeX; a dollar of money stays text.
import { expect, test } from './app'

test('a formula in an answer is drawn, and a price with a dollar stays as written', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push('La soluzione è \\(x = \\frac{7 - 3}{2}\\) e costa 5$ in tutto.\n\n$$\nx^2 - 5x + 6 = 0\n$$')
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Risolvi')
  await window.getByRole('button', { name: 'Invia' }).click()
  const answer = window.locator('article').last()
  await expect(answer.locator('.katex').first()).toBeVisible()
  await expect(answer.locator('.katex-display')).toHaveCount(1)
  await expect(answer.getByText('e costa 5$ in tutto.')).toBeVisible()
  // What is drawn has no LaTeX left in it (the source stays only for screen readers).
  await expect(answer.locator('.katex-html').first()).not.toContainText('\\')
})
