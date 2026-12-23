// Voice notes where Apple's recognition is not there. Everywhere: a WhatsApp-like note reaches whisper.cpp as plain WAV
// (a stand-in that refuses anything else). With WHISPER=1, on Windows: the real program is downloaded by the button, and
// the note becomes its words (`.github/workflows/vocali.yml`).
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from './app'

// Made with Piper's public voice «paola»: «Ciao, ci vediamo domani alle otto davanti alla stazione.»
const NOTE = readFileSync('test/fixtures/voice-note.opus')

/** Sends the note as a phone does from its share sheet. */
const send = async (address: string) =>
  (await (await fetch(`${address.replace(/\/$/, '')}/api/send`, { method: 'POST', body: NOTE })).json()) as {
    ok: boolean
    answer?: string
    errore?: string
  }

test('a voice note reaches whisper.cpp as WAV, and its words go back to the phone', async ({ fioca }) => {
  test.skip(process.platform === 'win32', 'the stand-in is a shell script')
  const { app, address, window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const root = mkdtempSync(join(tmpdir(), 'fioca-e2e-whisper-'))
  try {
    // Without the helpers of the Mac, as on Windows.
    for (const name of ['python', 'resources', 'out', 'node_modules', 'package.json'])
      symlinkSync(resolve(name), join(root, name))
    const data = await app.evaluate(({ app: electron }, folder) => {
      electron.getAppPath = () => folder
      return electron.getPath('userData')
    }, root)
    expect((await send(address)).ok).toBe(false)
    const folder = join(data, 'whisper')
    mkdirSync(folder)
    writeFileSync(join(folder, 'ggml-small.bin'), '')
    // RIFF, WAVE, one channel, 16,000 samples a second.
    writeFileSync(
      join(folder, 'whisper-cli'),
      `#!/bin/sh
head=$(od -An -tx1 -N 28 "$4" | tr -d ' \\n')
case "$head" in 52494646*57415645*0100803e0000*) echo " Ciao, ci vediamo domani, $(wc -c < "$4" | tr -d ' ') byte." ;; *) exit 1 ;; esac
`
    )
    chmodSync(join(folder, 'whisper-cli'), 0o755)
    const { ok, answer } = await send(address)
    expect(ok).toBe(true)
    const bytes = Number(/(\d+) byte/.exec(answer ?? '')?.[1])
    // Three seconds of sound, two bytes for each sample.
    expect(bytes).toBeGreaterThan(90_000)
    expect(bytes).toBeLessThan(100_000)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('on Windows the button downloads the real program, and the note becomes its words', async ({ fioca }) => {
  test.skip(!process.env.WHISPER || process.platform !== 'win32', 'only by hand, or on GitHub: it downloads 200 MB')
  test.setTimeout(15 * 60_000)
  const { app, address, window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  expect((await send(address)).ok).toBe(false)
  await window.getByRole('button', { name: 'Impostazioni' }).click()
  const row = window.locator('div', { hasText: /^Vocali e riunioni in testo/ }).last()
  await expect(row).toBeVisible()
  await window.getByRole('button', { name: 'Scarica', exact: true }).last().click()
  await expect(window.getByText('Pronto: i vocali e le riunioni diventano testo su questo computer.')).toBeVisible({
    timeout: 12 * 60_000
  })
  const folder = join(await app.evaluate(({ app: electron }) => electron.getPath('userData')), 'whisper')
  const names = readdirSync(folder)
  expect(names).toContain('whisper-cli.exe')
  expect(names.filter((name) => /server|test|stream|\.zip|\.part/.test(name))).toEqual([])
  const { ok, answer, errore } = await send(address)
  console.log(`heard: ${answer ?? errore}`)
  expect(ok).toBe(true)
  expect(answer).toMatch(/domani/i)
  expect(answer).toMatch(/stazione/i)
  // Taken away, nothing of it stays.
  await window.evaluate(() =>
    (globalThis as unknown as { lume: { whisper: { remove: () => Promise<unknown> } } }).lume.whisper.remove()
  )
  expect(existsSync(folder) ? readdirSync(folder) : []).toEqual([])
})
