// «Photograph a window»: the list, the picture in the message, and what is said when macOS says no.
// ! The system's windows are made up here: the real screen is never looked at.
import type { ElectronApplication, Page } from '@playwright/test'
import { expect, test } from './app'

// The line is only on the Mac and Windows.
test.skip(process.platform === 'linux', 'no window pictures on Linux')

/** Replaces what the system says about the open windows. */
const fakeWindows = (app: ElectronApplication, access: string) =>
  app.evaluate(({ desktopCapturer, nativeImage, systemPreferences, BrowserWindow }, status) => {
    const own = BrowserWindow.getAllWindows()[0].getMediaSourceId()
    const windows = [
      { id: own, name: 'Fioca' },
      { id: 'window:900001:0', name: 'Posta in arrivo' },
      { id: 'window:900002:0', name: 'Preferenze' }
    ]
    desktopCapturer.getSources = (async (options: { thumbnailSize: { width: number; height: number } }) => {
      const { width } = options.thumbnailSize
      const height = Math.round(width / 2)
      const thumbnail = nativeImage.createFromBitmap(Buffer.alloc(width * height * 4, 160), { width, height })
      return windows.map((window) => ({ ...window, thumbnail }))
    }) as never
    systemPreferences.getMediaAccessStatus = (() => status) as never
  }, access)

/** Opens the sheet from the plus button. */
async function open(window: Page) {
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega', exact: true }).click()
  await window.getByRole('menuitem', { name: 'Fotografa una finestra…' }).click()
  return window.getByRole('dialog', { name: 'Quale finestra?' })
}

test('one picture of the window picked goes in the message, and the request is begun', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  await fakeWindows(app, 'granted')
  const sheet = await open(window)
  await expect(sheet.getByRole('button', { name: 'Posta in arrivo' })).toBeVisible()
  // Fioca does not offer itself, and says that the model never clicks.
  await expect(sheet.getByRole('button', { name: 'Fioca', exact: true })).toHaveCount(0)
  await expect(sheet).toContainText('non clicca mai')
  // The model of the test stays here: nothing about going online.
  await expect(sheet).not.toContainText('va online')
  if (process.env.SHOT_DIR) await window.screenshot({ path: `${process.env.SHOT_DIR}/wp-1.png` })
  await sheet.getByRole('button', { name: 'Preferenze' }).click()
  await expect(sheet).toHaveCount(0)
  const box = window.locator('#messaggio')
  await expect(box).toHaveValue('In questa finestra, dove clicco per ')
  await expect(box).toBeFocused()
  await window.keyboard.type('cambiare lingua?')
  if (process.env.SHOT_DIR) await window.screenshot({ path: `${process.env.SHOT_DIR}/wp-2.png` })
  ollama.replies.push('Tocca «Lingua», in alto.')
  await box.press('Enter')
  await expect(window.getByText('Tocca «Lingua», in alto.')).toBeVisible()
  await expect(window.locator('[data-bolla] img')).toHaveCount(1)
})

test('a window that was not shown cannot be asked for', async ({ fioca }) => {
  const { app, window } = fioca
  await fakeWindows(app, 'granted')
  const taken = await window.evaluate(async () => {
    const page = globalThis as unknown as {
      lume: { windowPhoto: { list: () => Promise<unknown>; take: (id: unknown) => Promise<Uint8Array | null> } }
    }
    const before = await page.lume.windowPhoto.take('window:900001:0')
    await page.lume.windowPhoto.list()
    const odd = [await page.lume.windowPhoto.take('screen:1:0'), await page.lume.windowPhoto.take({ id: 1 })]
    return [before, ...odd, (await page.lume.windowPhoto.take('window:900001:0')) !== null]
  })
  expect(taken).toEqual([null, null, null, true])
})

test('without the permission of macOS it says where to give it', async ({ fioca }) => {
  test.skip(process.platform !== 'darwin', 'only macOS asks')
  const { app, window } = fioca
  await fakeWindows(app, 'denied')
  const sheet = await open(window)
  await expect(sheet).toContainText('Registrazione schermo')
  await expect(sheet.getByRole('button', { name: 'Apri le Impostazioni di Sistema' })).toBeVisible()
  await fakeWindows(app, 'granted')
  await sheet.getByRole('button', { name: 'Riprova' }).click()
  await expect(sheet.getByRole('button', { name: 'Posta in arrivo' })).toBeVisible()
})
