// The meeting button: where the computer can give its own sound it opens a menu with the two sources.
// Nothing is recorded here, so no permission of the system is asked. Then the words of a meeting, heard again.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { devices, webkit } from '@playwright/test'
import { encodeWav } from '../src/shared/wav'
import { expect, skipNews, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

test('the meeting button offers the microphone alone or with the computer sound', async ({ fioca }) => {
  test.skip(process.platform === 'linux', 'Linux gives no computer sound: the button records at once')
  const { window } = fioca
  await window.getByRole('button', { name: 'Voce e riunioni' }).click()
  await expect(window.getByRole('menuitem', { name: 'Solo microfono' })).toBeVisible()
  await expect(window.getByRole('menuitem', { name: 'Microfono e audio del computer' })).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(window.getByRole('menuitem', { name: 'Solo microfono' })).toBeHidden()
})

/** Six seconds of a low tone, as the meeting button records it. */
function tone(): Buffer {
  const rate = 16_000
  const samples = Int16Array.from({ length: rate * 6 }, (_, at) =>
    Math.round(Math.sin((at / rate) * 2 * Math.PI * 220) * 900)
  )
  return Buffer.from(encodeWav([samples], rate))
}

test('a click on a sentence of a meeting plays the recording from there', async ({ fioca }) => {
  const { app, window, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const text = 'Buongiorno a tutti. Parliamo del bilancio. Marta porta i documenti.'
  await app.evaluate(({ ipcMain }, words) => {
    ipcMain.removeHandler('audio:transcribe')
    ipcMain.handle('audio:transcribe', () => ({
      text: words,
      times: [
        [0, 0.2],
        [20, 2],
        [43, 4]
      ]
    }))
  }, text)
  const data = await app.evaluate(({ app: electron }) => electron.getPath('userData'))
  mkdirSync(join(data, 'meetings'), { recursive: true })
  const file = join(data, 'meetings', 'Riunione 2026-12-22 15.04.wav')
  writeFileSync(file, tone())
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles(file)
  await expect(window.getByRole('button', { name: /^Leggi Riunione/ })).toBeVisible()
  await window.locator('#messaggio').fill('Riassumi')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText(FAKE_REPLY)).toBeVisible()

  await window.getByRole('button', { name: 'Riunione 2026-12-22 15.04.wav', exact: true }).click()
  const viewer = window.getByRole('dialog', { name: /^Riunione/ })
  const sentence = viewer.getByRole('button', { name: 'Riascolta da 0:02: Parliamo del bilancio.' })
  await sentence.click()
  const heard = () =>
    viewer.locator('audio').evaluate((sound: HTMLAudioElement) => [sound.paused, sound.currentTime] as const)
  await expect.poll(async () => (await heard())[1]).toBeGreaterThan(2)
  expect((await heard())[1]).toBeLessThan(4)
  await expect(sentence).toHaveAttribute('aria-pressed', 'true')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/spoken.png` })
  await sentence.click()
  await expect.poll(async () => (await heard())[0]).toBe(true)
  await expect(sentence).toHaveAttribute('aria-pressed', 'false')
  // Words that go over from a sentence to the next are found as well.
  await window.keyboard.press('ControlOrMeta+f')
  await viewer.getByRole('textbox', { name: 'Cerca nel documento' }).fill('bilancio. marta')
  await expect(viewer.getByText('1 di 1')).toBeVisible()
  await window.keyboard.press('Escape')
  await window.keyboard.press('Escape')

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await phone.getByRole('button', { name: 'Riunione 2026-12-22 15.04.wav', exact: true }).tap()
    const there = phone.getByRole('dialog', { name: /^Riunione/ })
    await expect(there.getByText(text)).toBeVisible()
    // The recording stays on the computer.
    await expect(there.getByRole('button', { name: /^Riascolta/ })).toHaveCount(0)
  } finally {
    await browser.close()
  }
})
