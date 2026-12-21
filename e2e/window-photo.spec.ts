// «Photograph a window»: the list, the picture in the message, and what is said when macOS says no.
// ! The system's windows are made up here: the real screen is never looked at.
import type { ElectronApplication, Page } from '@playwright/test'
import { expect, test } from './app'
import { FAKE_MODEL } from './fakeOllama'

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

test('after an answer the same window is photographed again for the next step, one click at a time', async ({
  fioca
}) => {
  const { app, window, ollama } = fioca
  await fakeWindows(app, 'granted')
  const sheet = await open(window)
  await sheet.getByRole('button', { name: 'Preferenze' }).click()
  ollama.replies.push('Tocca «Lingua», in alto.', 'Ora scegli «Italiano».')
  await expect(window.locator('#messaggio')).toBeFocused()
  await window.keyboard.type('cambiare lingua?')
  await window.keyboard.press('Enter')
  const card = window.getByRole('region', { name: 'Guida su «Preferenze»' })
  await expect(card.getByText('passo 1')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/guide.png` })
  // What is being written is not touched by the step.
  await window.locator('#messaggio').fill('Appunto mio')
  await card.getByRole('button', { name: 'Fatto, e adesso?' }).click()
  await expect(window.getByText('Ora scegli «Italiano».')).toBeVisible()
  await expect(card.getByText('passo 2')).toBeVisible()
  await expect(card).toHaveCount(1)
  await expect(window.locator('[data-bolla] img')).toHaveCount(2)
  await expect(window.locator('#messaggio')).toHaveValue('Appunto mio')

  // Closed meanwhile: it says so, and nothing is sent.
  await app.evaluate(({ desktopCapturer }) => {
    desktopCapturer.getSources = (async () => []) as never
  })
  await card.getByRole('button', { name: 'Fatto, e adesso?' }).click()
  await expect(card.getByText('Quella finestra non c’è più')).toBeVisible()
  await card.getByRole('button', { name: 'Ho finito' }).click()
  await expect(card).toHaveCount(0)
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

test('the small window photographs the window behind it and goes on step by step', async ({ fioca }) => {
  const { app, ollama, window: main } = fioca
  await fakeWindows(app, 'granted')
  await main.evaluate((model) => (globalThis as any).lume.saveSettings({ defaultModel: model }), FAKE_MODEL)
  /** Whether the small window is on the screen. */
  const isShown = () =>
    app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().some((item) => item.webContents.getURL().includes('#rapida') && item.isVisible())
    )
  // ! The shortcut hides the window when it is open: after Escape it must be gone first, or it is put away twice.
  const openQuick = async () => {
    await expect.poll(isShown).toBe(false)
    await app.evaluate(({ app: electron }) => electron.emit('second-instance', {}, ['fioca://rapida'], ''))
    await expect.poll(isShown).toBe(true)
  }
  await openQuick()
  await expect.poll(() => app.windows().find((page) => page.url().includes('#rapida'))).toBeTruthy()
  const quick = app.windows().find((page) => page.url().includes('#rapida'))!
  await quick.getByRole('button', { name: 'Fotografa la finestra qui dietro' }).click()
  await expect(quick.getByText('Con una foto di «Posta in arrivo»')).toBeVisible()
  await quick.getByRole('button', { name: 'Un’altra' }).click()
  await expect(quick.getByText('Con una foto di «Preferenze»')).toBeVisible()
  const field = quick.getByPlaceholder('Chiedi a Fioca…')
  await expect(field).toHaveValue('In questa finestra, dove clicco per ')
  await field.fill('dove clicco per la lingua?')
  ollama.replies.push('Tocca «Lingua», in alto.', 'Ora scegli «Italiano».')
  await field.press('Enter')
  await expect(quick.getByText('Tocca «Lingua», in alto.')).toBeVisible()
  if (process.env.SHOT) await quick.screenshot({ path: `${process.env.SHOT}/guide-quick.png` })
  // Put away to make the step, it comes back where it was.
  await quick.keyboard.press('Escape')
  await openQuick()
  await quick.getByRole('button', { name: 'Fatto, e adesso?' }).click()
  await expect(quick.getByText('Ora scegli «Italiano».')).toBeVisible()
  // One chat, with a photo for each step.
  const photos = await main.evaluate(async () => {
    const state = await (globalThis as any).lume.getState()
    const chat = state.conversations.find((item: any) => item.id === state.activeId)
    return chat.messages.filter((message: any) => message.images?.length).length
  })
  expect(photos).toBe(2)
  await quick.getByRole('button', { name: 'Ho finito' }).click()
  await quick.keyboard.press('Escape')
  await openQuick()
  await expect(quick.getByText('Ora scegli «Italiano».')).toHaveCount(0)
})
