// Two copies as two computers of the house: one is paired with the other by its code, opens it in a window of its own,
// changes only what it may, and is out as soon as it is taken away.
import type { ElectronApplication, Page } from '@playwright/test'
import { expect, openCopy, test } from './app'

process.env.LUME_PAIR_LOCAL = '1'

/** Opens the Phone tab of the Settings. */
async function phoneTab(page: Page): Promise<void> {
  await expect(page.locator('#messaggio')).toBeEnabled()
  await page.getByRole('button', { name: 'Impostazioni' }).first().click()
  await page.getByRole('button', { name: 'Telefono', exact: true }).click()
}
/** The settings of the server, as its own window sees them. */
const settingsOf = (page: Page) => page.evaluate(async () => (await (globalThis as any).lume.getState()).settings)
/** Waits for the window on the other computer. */
async function windowOn(app: ElectronApplication, click: () => Promise<void>): Promise<Page> {
  const opened = app.waitForEvent('window')
  await click()
  return opened
}

test('a computer is paired with a code, manages what it may, and is taken away', async ({ fioca }) => {
  // Without a place to lock the key of the server nothing opens to the house, on purpose: the Linux of GitHub has none.
  const canLock = await fioca.app.evaluate(({ safeStorage }) => safeStorage.isEncryptionAvailable())
  test.skip(!canLock, 'no keychain on this computer')
  const other = await openCopy({})
  try {
    await phoneTab(fioca.window)
    await fioca.window.getByRole('button', { name: 'Aggiungi un computer' }).click()
    const code = fioca.window.getByRole('status').filter({ hasText: 'Indirizzo' })
    await expect(code).toContainText('una volta sola')
    const text = await code.innerText()
    const address = /127\.0\.0\.1:\d+/.exec(text)![0]
    const figures = /\b\d{3} \d{3}\b/.exec(text)![0]
    const mark = /Segno: ([0-9a-f]{4}(?: [0-9a-f]{4}){3})/.exec(text)![1]
    if (process.env.SHOT) await fioca.window.screenshot({ path: `${process.env.SHOT}/pair-code.png` })

    await phoneTab(other.window)
    await other.window.getByLabel('Indirizzo', { exact: true }).fill(address)
    await other.window.getByLabel('Codice', { exact: true }).fill(figures)
    await other.window.getByRole('button', { name: 'Associa', exact: true }).click()
    await expect(other.window.getByText(`Associato a ${address}`)).toBeVisible()
    await expect(other.window.getByText(`Segno: ${mark}`)).toBeVisible()
    // The server sees it at once, and the code is gone.
    await expect(fioca.window.getByRole('button', { name: /^Togli: / })).toBeVisible()
    await expect(code).toHaveCount(0)

    const there = await windowOn(other.app, () =>
      other.window.getByRole('button', { name: 'Apri', exact: true }).click()
    )
    await expect(there.getByText('Una lente raccoglie la luce')).toBeVisible()
    // The page never has the key, and with the permissions off it changes nothing of the server.
    expect(await there.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/Bearer|key"/)
    const before = (await settingsOf(fioca.window)).ollamaUrl
    const change = (url: string) =>
      there.evaluate((ollamaUrl) => (globalThis as any).lume.saveSettings({ ollamaUrl, telegramOn: true }), url)
    await change('http://192.168.1.77:11434')
    expect((await settingsOf(fioca.window)).ollamaUrl).toBe(before)

    await fioca.window.getByRole('switch', { name: /^Modello e server/ }).click()
    await expect.poll(async () => (await settingsOf(fioca.window)).devicePermissions.connections).toBe(true)
    await change('http://192.168.1.77:11434')
    expect((await settingsOf(fioca.window)).ollamaUrl).toBe('http://192.168.1.77:11434')
    expect((await settingsOf(fioca.window)).telegramOn).toBe(false)
    // Its own Fioca has told the news: they do not cover this window too.
    await expect(there.getByRole('dialog')).toHaveCount(0)
    // What the permission opens is on screen there, and only that.
    await there.getByRole('button', { name: 'Impostazioni' }).first().click()
    const sheet = there.getByRole('dialog', { name: 'Impostazioni' })
    await expect(sheet.getByRole('button', { name: 'Strumenti' })).toHaveCount(0)
    await sheet.getByRole('button', { name: 'Modello', exact: true }).click()
    await expect(sheet.getByRole('textbox', { name: /Ollama/ })).toHaveValue('http://192.168.1.77:11434')
    await expect(sheet.getByRole('button', { name: 'Sfoglia' })).toHaveCount(0)
    await there.keyboard.press('Escape')
    if (process.env.SHOT) await fioca.window.screenshot({ path: `${process.env.SHOT}/pair-list.png` })

    await fioca.window.getByRole('button', { name: /^Togli: / }).click()
    await there.close()
    await other.window.getByRole('button', { name: 'Apri', exact: true }).click()
    await expect(other.window.getByRole('alert')).toContainText('non risponde nessuno')
    // Known no more, but with the door open for somebody else.
    await fioca.window.getByRole('button', { name: 'Aggiungi un computer' }).click()
    await expect(code).toBeVisible()
    await other.window.getByRole('button', { name: 'Apri', exact: true }).click()
    await expect(other.window.getByRole('alert')).toContainText('ha tolto questo dall’elenco')
    await other.window.getByRole('button', { name: 'Dimentica' }).click()
    await expect(other.window.getByRole('button', { name: 'Associa', exact: true })).toBeVisible()
  } finally {
    await other.close()
  }
})
