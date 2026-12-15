// The meeting button: where the computer can give its own sound it opens a menu with the two sources.
// Nothing is recorded here, so no permission of the system is asked.
import { expect, test } from './app'

test('the meeting button offers the microphone alone or with the computer sound', async ({ fioca }) => {
  test.skip(process.platform === 'linux', 'Linux gives no computer sound: the button records at once')
  const { window } = fioca
  await window.getByRole('button', { name: 'Registra una riunione' }).click()
  await expect(window.getByRole('menuitem', { name: 'Solo microfono' })).toBeVisible()
  await expect(window.getByRole('menuitem', { name: 'Microfono e audio del computer' })).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(window.getByRole('menuitem', { name: 'Solo microfono' })).toBeHidden()
})
