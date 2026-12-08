// The menu of the computer follows the language chosen in the Settings, also while Fioca is on.
import { expect, test } from './app'

test.use({ extra: { language: 'en' } })

test('the menu is in English and changes with the language', async ({ fioca }) => {
  const { app, window } = fioca
  /** The names at the top of the menu. */
  const titles = () => app.evaluate(({ Menu }) => Menu.getApplicationMenu()?.items.map((item) => item.label))
  await expect.poll(titles).toEqual(['Fioca', 'Edit', 'View', 'Chat', 'Window'])
  await window.evaluate(() => (globalThis as any).lume.saveSettings({ lingua: 'it' }))
  await expect.poll(titles).toEqual(['Fioca', 'Modifica', 'Vista', 'Conversazione', 'Finestra'])
})
