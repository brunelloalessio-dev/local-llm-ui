// «Rifai» on a passage selected in an answer: the passage changes inside the answer, and «Annulla» puts it back.
import { expect, test } from './app'

/**
 * Selects a piece of the text of the first answer on screen.
 *
 * @param page - the window
 * @param piece - the text to select, as it is shown
 */
async function select(page: import('@playwright/test').Page, piece: string) {
  await page.evaluate((wanted) => {
    const paragraph = document.querySelector('[data-risposta] .markdown p')!
    const text = paragraph.firstChild as Text
    const start = text.data.indexOf(wanted)
    const range = document.createRange()
    range.setStart(text, start)
    range.setEnd(text, start + wanted.length)
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(range)
  }, piece)
}

test('a selected passage is redone inside the answer, and «Annulla» puts the old one back', async ({ fioca }) => {
  const { window, ollama } = fioca
  const answer = window.locator('[data-risposta]').first()
  await expect(answer).toContainText('Una lente raccoglie la luce della lampada in un fascio.')
  ollama.chores.push('«concentra il chiarore»')

  await select(window, 'raccoglie la luce')
  await window.getByRole('button', { name: 'Rifai', exact: true }).last().click()
  // The new passage takes the place of the old one: no new message, quotes the model added dropped.
  await expect(answer).toContainText('Una lente concentra il chiarore della lampada in un fascio.')
  await expect(window.locator('[data-risposta]')).toHaveCount(1)
  expect(ollama.questions.length).toBe(0)
  await window.getByRole('button', { name: 'Annulla' }).click()
  await expect(answer).toContainText('Una lente raccoglie la luce della lampada in un fascio.')
  await expect(window.getByRole('status', { name: 'Pezzo rifatto' })).toHaveCount(0)
})

test('a passage the model cannot redo says so, and the answer stays as it was', async ({ fioca }) => {
  const { window, ollama } = fioca
  const answer = window.locator('[data-risposta]').first()
  await expect(answer).toContainText('Una lente raccoglie')
  ollama.chores.push('   ')
  await select(window, 'in un fascio')
  await window.getByRole('button', { name: 'Rifai', exact: true }).last().click()
  await expect(window.getByText('Non sono riuscito a rifare il pezzo.')).toBeVisible()
  await window.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(answer).toContainText('Una lente raccoglie la luce della lampada in un fascio.')
})
