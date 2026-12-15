// The star at the top of the chat: it appears with the first bookmark, lists the marked answers and
// goes away with the last one.
import { expect, test } from './app'

test('a bookmark puts the star at the top of the chat, and taking it away removes the star', async ({ fioca }) => {
  const { window } = fioca
  const star = window.getByRole('button', { name: 'Segnalibri di questa chat' })
  await expect(window.locator('#messaggio')).toBeEnabled()
  await expect(star).toHaveCount(0)

  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByRole('menuitem', { name: 'Metti un segnalibro' }).click()
  await expect(star).toHaveText('1')
  await star.click()
  await expect(window.getByRole('menuitem', { name: /Una lente raccoglie la luce/ })).toBeVisible()
  await window.getByRole('menuitem', { name: /Una lente raccoglie la luce/ }).click()

  await window.getByRole('button', { name: 'Altro' }).last().click()
  await window.getByRole('menuitem', { name: 'Togli il segnalibro' }).click()
  await expect(star).toHaveCount(0)
})
