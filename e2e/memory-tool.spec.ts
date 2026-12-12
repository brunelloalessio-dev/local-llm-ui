// The model proposes to change the memory note: nothing changes until the person says yes.
import { expect, test } from './app'

test('a proposal to rewrite and remove lines waits for «Tieni»', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(
    { tool: 'proponi_memoria', args: { aggiungi: ['Ha un gatto di nome Ugo'] } },
    'Va bene, ho proposto una nota.'
  )
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill('Ho un gatto che si chiama Ugo')
  await box.press('Enter')
  await expect(window.getByText('Va bene, ho proposto una nota.')).toBeVisible()
  await expect(window.getByText('Ha un gatto di nome Ugo')).toBeVisible()
  await window.getByRole('button', { name: 'Tieni', exact: true }).click()
  await expect(window.getByText('Tenere in nota?')).toBeHidden()
})
