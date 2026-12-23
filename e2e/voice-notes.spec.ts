// Voice notes such as those of WhatsApp: read on the computer, put in order, from the window and from the phone.
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { devices, webkit, type ElectronApplication, type Page } from '@playwright/test'
import { expect, skipNews, test } from './app'

/** A second of a plain tone, in the format of WhatsApp. */
const TONE = readFileSync(join(__dirname, '..', 'test', 'fixtures', 'tone.opus'))

/** A voice note with a name. */
const voice = (name: string) => ({ name, mimeType: 'audio/ogg', buffer: TONE })

/** Picks files through the «Allega» menu. */
async function attach(page: Page, files: ReturnType<typeof voice>[]) {
  await page.getByRole('button', { name: 'Allega' }).click()
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles(files)
}

/**
 * Puts a made-up speech recognition in the window's place, which remembers what it was given.
 *
 * @param app the running app
 * @param onlyWav true to refuse anything but WAV, as whisper.cpp does on Windows
 */
const fakeSpeech = (app: ElectronApplication, onlyWav = false) =>
  app.evaluate(({ ipcMain }, wavOnly) => {
    const seen = ((globalThis as any).heard = [] as { extension: string; bytes: number; head: string }[])
    ipcMain.removeHandler('audio:transcribe')
    ipcMain.handle('audio:transcribe', (_event, data: Uint8Array, extension: string) => {
      seen.push({ extension, bytes: data.length, head: Buffer.from(data.subarray(0, 4)).toString() })
      if (wavOnly && extension !== 'wav') return { error: 'unsupported' }
      return { text: `Parole numero ${seen.length}` }
    })
  }, onlyWav)

test('some voice notes become one text in the order they were sent, and one click sums them up', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await fakeSpeech(app)
  await attach(window, [
    voice('WhatsApp Audio 2026-12-22 at 10.15.30.opus'),
    voice('WhatsApp Audio 2026-12-21 at 18.00.00.opus')
  ])
  await window.getByRole('button', { name: 'Leggi 2 vocali' }).click()
  const text = window.getByRole('dialog', { name: '2 vocali' })
  await expect(text).toContainText(/Vocale 1 di 2 · lunedì 21 dicembre 2026, 18:00.*Parole numero 2.*Vocale 2 di 2/s)
  await expect(text).toContainText(/martedì 22 dicembre 2026, 10:15 · WhatsApp Audio.*Parole numero 1/s)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/voice-text.png` })
  await window.keyboard.press('Escape')
  // Nothing was asked by itself, and the message is still empty.
  await expect(window.locator('#messaggio')).toHaveValue('')
  expect(ollama.contexts).toHaveLength(0)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/voice-chip.png` })
  ollama.replies.push('Domani alle nove.')
  await window.getByRole('button', { name: 'Riassumi', exact: true }).click()
  await expect(window.getByText('Domani alle nove.')).toBeVisible()
  expect(ollama.contexts.at(-1)).toContain('Parole numero 2')
})

test('where only plain sound is read, the page turns the voice note into it', async ({ fioca }) => {
  const { app, window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await fakeSpeech(app, true)
  await attach(window, [voice('PTT-20261222-WA0003.opus')])
  await window.getByRole('button', { name: 'Leggi PTT-20261222-WA0003.opus' }).click()
  await expect(window.getByRole('dialog')).toContainText('Parole numero 2')
  const heard = await app.evaluate(() => (globalThis as any).heard)
  expect(heard.map(({ extension }: { extension: string }) => extension)).toEqual(['opus', 'wav'])
  expect(heard[1].head).toBe('RIFF')
  // A second at 16 kHz, two bytes a sample.
  expect(heard[1].bytes).toBeGreaterThan(30_000)
  expect(heard[1].bytes).toBeLessThan(36_000)
})

test('from the phone a voice note is read by the computer', async ({ fioca }) => {
  test.skip(process.platform !== 'darwin', 'the made-up helper is a script of the Mac')
  const root = mkdtempSync(join(tmpdir(), 'fioca-voice-'))
  const native = join(root, 'build', 'native')
  mkdirSync(native, { recursive: true })
  for (const name of ['python', 'resources', 'out', 'node_modules', 'package.json'])
    symlinkSync(resolve(name), join(root, name))
  const helper = join(native, 'dictation-helper')
  // It checks the sound arrived whole, turned into WAV by the phone: such a file starts with these letters.
  const answer = '{"text":"Porta il contratto","times":[[0,0.2]]}'
  writeFileSync(helper, `#!/bin/sh\n[ "$(head -c 4 "$3")" = RIFF ] && echo '${answer}'\n`)
  chmodSync(helper, 0o755)
  await fioca.app.evaluate(({ app }, folder) => {
    app.getAppPath = () => folder
  }, root)
  await fioca.window.evaluate(() => (window as any).lume.saveSettings({ keepVoiceNotes: true }))
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await expect(phone.locator('#messaggio')).toBeEnabled()
    await attach(phone, [voice('WhatsApp Audio 2026-12-22 at 10.15.30.opus')])
    await phone.getByRole('button', { name: /^Leggi WhatsApp Audio/ }).tap()
    await expect(phone.getByRole('dialog')).toContainText('Porta il contratto')
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/voice-phone.png` })
    await phone.keyboard.press('Escape')
    await phone.locator('#messaggio').fill('Cosa dice?')
    await phone.getByRole('button', { name: 'Invia' }).tap()
    // The sound stays on the computer, and the phone is told nothing about where.
    const data = await fioca.app.evaluate(({ app }) => app.getPath('userData'))
    const meetings = join(data, 'meetings')
    // The folder is made with the first sound: until then there is nothing to list.
    await expect
      .poll(() => existsSync(meetings) && readdirSync(meetings).filter((name) => name.startsWith('voice-')).length)
      .toBe(1)
    await expect(phone.getByRole('button', { name: /^Riascolta/ })).toHaveCount(0)
    await fioca.window.getByRole('button', { name: /^WhatsApp Audio/ }).click()
    await expect(fioca.window.getByRole('button', { name: /^Riascolta da 0:00: Porta il contratto/ })).toBeVisible()
  } finally {
    await browser.close()
  }
})

test('a voice note is answered with a message to copy, then made more formal', async ({ fioca }) => {
  const { app, window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await fakeSpeech(app)
  await attach(window, [voice('PTT-20261222-WA0003.opus')])
  ollama.replies.push('«Ciao Marta, va bene **giovedì** alle 9!»')
  await window.getByRole('button', { name: 'Rispondi', exact: true }).click()
  const bar = window.getByRole('group', { name: 'Messaggio da incollare' })
  await expect(bar.getByRole('button')).toHaveText(['Copia il messaggio', 'Più corto', 'Più formale'])
  expect(ollama.contexts.at(-1)).toContain('niente virgolette')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/voice-reply.png` })
  // ! Not the real clipboard: it holds what whoever uses this computer has copied.
  await window.evaluate(() => {
    navigator.clipboard.writeText = async (text) => void ((globalThis as any).copied = text)
  })
  await bar.getByRole('button', { name: 'Copia il messaggio' }).click()
  await expect(bar.getByRole('button', { name: 'Copiato' })).toBeVisible()
  const copied = await window.evaluate(() => (globalThis as any).copied)
  expect(copied).toBe('Ciao Marta, va bene *giovedì* alle 9!')
  ollama.replies.push('Buongiorno Marta, confermo giovedì alle 9.')
  await bar.getByRole('button', { name: 'Più formale' }).click()
  await expect(window.getByText('Buongiorno Marta, confermo giovedì alle 9.')).toBeVisible()
  // The new version is still a message to copy.
  await expect(bar).toBeVisible()
  expect(ollama.contexts.at(-1)).toContain('più formale')

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    // As on the home network, where the page has no share sheet.
    await phone.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }))
    await phone.goto(address)
    const open = phone.getByRole('link', { name: 'Apri WhatsApp' })
    await expect(open).toHaveAttribute('href', /^whatsapp:\/\/send\?text=Buongiorno%20Marta/)
    if (process.env.SHOT) await phone.screenshot({ path: `${process.env.SHOT}/voice-reply-phone.png` })
  } finally {
    await browser.close()
  }
})

test('with the switch on, a click on a sentence of a voice note plays it, from a copy kept here', async ({ fioca }) => {
  const { app, window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await app.evaluate(({ ipcMain }) => {
    ipcMain.removeHandler('audio:transcribe')
    ipcMain.handle('audio:transcribe', () => ({ text: 'Porta il contratto.', times: [[0, 0.2]] }))
  })
  await window.evaluate(() => (window as any).lume.saveSettings({ keepVoiceNotes: true }))
  await attach(window, [voice('PTT-20261222-WA0003.opus'), voice('PTT-20261222-WA0004.opus')])
  await window.locator('#messaggio').fill('Cosa dice?')
  await window.getByRole('button', { name: 'Invia' }).click()
  await window.getByRole('button', { name: '2 vocali', exact: true }).click()
  const viewer = window.getByRole('dialog', { name: '2 vocali' })
  // The second note starts a second in: its sentence plays from there.
  await viewer.getByRole('button', { name: /^Riascolta da 0:01: Porta il contratto/ }).click()
  const heard = () => viewer.locator('audio').evaluate((sound: HTMLAudioElement) => sound.currentTime)
  await expect.poll(heard).toBeGreaterThan(1)
  const data = await app.evaluate(({ app: electron }) => electron.getPath('userData'))
  expect(readdirSync(join(data, 'meetings')).filter((name) => name.startsWith('voice-'))).toHaveLength(1)
})
