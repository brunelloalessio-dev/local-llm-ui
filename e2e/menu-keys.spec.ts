// The commands of the app's menu that act on the open chat: redo, copy, Web and the sidebar.
import type { ElectronApplication } from '@playwright/test'
import { expect, test } from './app'

/**
 * Clicks an entry of the app's menu, and waits until the page has heard it. ! The keys of a test reach the page by
 * another road: on a slow computer an Escape pressed next closed the sheet before the command arrived. ! Not the keys: the system hands them to the menu, not to the page,
 * and a key sent by the test only reaches the page.
 *
 * @param app the running app
 * @param keys the keys of the entry, as Electron writes them
 */
const press = (app: ElectronApplication, keys: string) =>
  app.evaluate(async ({ BrowserWindow, Menu }, wanted) => {
    const entries = Menu.getApplicationMenu()?.items.flatMap((item) => item.submenu?.items ?? []) ?? []
    const entry = entries.find((item) => item.accelerator === wanted)
    if (!entry) throw new Error(`No entry with ${wanted}`)
    entry.click()
    // It goes after the command, by the same road: once it is back, the command was heard.
    await BrowserWindow.getAllWindows()[0].webContents.executeJavaScript('0')
  }, keys)

test('the menu redoes and copies the last answer, and switches Web', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  ollama.replies.push('La prima risposta.', 'La seconda risposta.')
  await window.locator('#messaggio').fill('Dimmi una cosa')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('La prima risposta.')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Rifai', exact: true })).toBeVisible()

  await press(app, 'CmdOrCtrl+Shift+C')
  await expect(window.getByRole('button', { name: 'Copiato' })).toBeVisible()

  // Under an open sheet the chat is not in sight: nothing is redone.
  await window.getByRole('button', { name: 'Liste', exact: true }).click()
  await expect(window.getByRole('dialog', { name: 'Le mie liste' })).toBeVisible()
  await press(app, 'CmdOrCtrl+Shift+R')
  await window.keyboard.press('Escape')
  await expect(window.getByRole('dialog', { name: 'Le mie liste' })).toBeHidden()
  await expect(window.getByText('La prima risposta.')).toBeVisible()

  // The same under the list of the shortcuts, which is where one would try them.
  // ! Out of the box without clicking the answer: on a slow computer the chat is still being redrawn.
  await window.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await window.keyboard.press('?')
  const list = window.getByRole('dialog', { name: 'Scorciatoie da tastiera' })
  await expect(list).toBeVisible()
  await press(app, 'CmdOrCtrl+Shift+R')
  await window.keyboard.press('Escape')
  await expect(list).toBeHidden()

  // And under a text opened beside the chat, once the window is made narrow and the text covers it.
  await window.setViewportSize({ width: 1200, height: 800 })
  await window.getByRole('button', { name: 'Allega', exact: true }).click()
  await window.getByRole('menuitem', { name: 'Scrivi con Fioca' }).click()
  const writing = window.getByRole('complementary', { name: 'Scrivi con Fioca' })
  await expect(writing).toBeVisible()
  await window.setViewportSize({ width: 850, height: 800 })
  await press(app, 'CmdOrCtrl+Shift+R')
  await window.setViewportSize({ width: 1200, height: 800 })
  await writing.getByRole('button', { name: 'Chiudi' }).click()
  await expect(writing).toBeHidden()
  await expect(window.getByText('La prima risposta.')).toBeVisible()
  expect(ollama.replies).toContain('La seconda risposta.')

  await press(app, 'CmdOrCtrl+Shift+R')
  await expect(window.getByText('La seconda risposta.')).toBeVisible()

  /** Whether Web is on in the open chat, as the computer keeps it. */
  const web = () =>
    window.evaluate(async () => {
      const state = await (globalThis as any).lume.getState()
      return Boolean(state.conversations.find((chat: { id: string }) => chat.id === state.activeId)?.webSearch)
    })
  await expect(window.getByRole('button', { name: 'Rifai', exact: true })).toBeVisible()
  const before = await web()
  await press(app, 'CmdOrCtrl+Shift+W')
  await expect.poll(web).toBe(!before)
})

test('the sidebar is put away and comes back from its button, and the quick jump still opens', async ({ fioca }) => {
  const { app, window } = fioca
  const lists = window.locator('aside').getByRole('button', { name: 'Liste', exact: true })
  const show = window.getByRole('button', { name: 'Mostra la barra a sinistra' })
  await expect(lists).toBeVisible()
  await expect(show).toHaveCount(0)

  await press(app, 'CmdOrCtrl+B')
  await expect(lists).toBeHidden()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/sidebar-away.png` })
  await window.getByText('Come funziona un faro?').click()
  await window.keyboard.press('ControlOrMeta+k')
  await expect(window.getByRole('dialog', { name: 'Salta a una chat o a un comando' })).toBeVisible()
  await window.keyboard.press('Escape')

  await show.click()
  await expect(lists).toBeVisible()

  // On a narrow window the key has nothing to put away, and leaves no surprise for when it is wide again.
  await window.setViewportSize({ width: 700, height: 800 })
  await press(app, 'CmdOrCtrl+B')
  await window.setViewportSize({ width: 1200, height: 800 })
  await expect(lists).toBeVisible()
  await expect(show).toHaveCount(0)
})
