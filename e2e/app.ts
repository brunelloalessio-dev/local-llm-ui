// Opens a copy of Fioca for a test: made-up data in a temporary folder, its own port, a fake Ollama.
// The real chats and the installed app are never touched.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { _electron, test as base, type ElectronApplication, type Page } from '@playwright/test'
import { FAKE_MODEL, startFakeOllama } from './fakeOllama'

/** The title of the made-up chat that is open when the app starts. */
export const SEEDED_TITLE = 'Il faro'

/** What a test receives. */
type Fioca = {
  window: Page
  /** The page the app serves to phones and other computers. */
  address: string
  /** The fake model: what reached it, and how it answers. */
  ollama: Awaited<ReturnType<typeof startFakeOllama>>
}

/**
 * Asks the system for a port nobody is using.
 *
 * @returns the port number
 */
async function freePort(): Promise<number> {
  const server = createServer()
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  const { port } = server.address() as AddressInfo
  await new Promise((closed) => server.close(closed))
  return port
}

/**
 * Writes the data the copy starts from, in the shape the app saves on disk.
 *
 * @param folder Empty folder that becomes the data folder.
 * @param ollamaUrl Address of the fake Ollama.
 */
function seed(folder: string, ollamaUrl: string): void {
  const time = Date.now()
  const turn = [
    { role: 'user', content: 'Come funziona un faro?' },
    { role: 'assistant', content: 'Una lente raccoglie la luce della lampada in un fascio.' }
  ]
  const data = {
    // ! soloMac keeps the test copy off the home network.
    settings: { ollamaUrl, model: FAKE_MODEL, soloMac: true, lingua: 'it' },
    conversations: [
      {
        id: 'faro',
        title: SEEDED_TITLE,
        mode: 'chat',
        model: FAKE_MODEL,
        webSearch: false,
        createdAt: time,
        updatedAt: time,
        quadernoId: 'personale',
        messages: turn.map((message, i) => ({ id: `faro-${i}`, ...message })),
        transcript: turn
      }
    ],
    activeId: 'faro'
  }
  writeFileSync(join(folder, 'dati.json'), JSON.stringify(data))
}

/**
 * Starts the built app on a data folder.
 *
 * @param folder Data folder of the copy.
 * @param port Port of its web page.
 * @returns the running app
 */
function launch(folder: string, port: number): Promise<ElectronApplication> {
  const env = { ...process.env, LUME_DATI: folder, LUME_PORTA: String(port) } as Record<string, string>
  // Set by some editors: Electron would start as plain Node.
  delete env.ELECTRON_RUN_AS_NODE
  // The Linux machines of GitHub do not allow the Chromium sandbox.
  const args = process.platform === 'linux' && process.env.CI ? ['--no-sandbox', '.'] : ['.']
  return _electron.launch({ args, cwd: resolve(__dirname, '..'), env })
}

export const test = base.extend<{ fioca: Fioca }>({
  fioca: async ({}, use, testInfo) => {
    const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-'))
    const ollama = await startFakeOllama()
    const port = await freePort()
    seed(folder, ollama.url)
    const app = await launch(folder, port)
    const window = await app.firstWindow()
    await use({ window, address: `http://127.0.0.1:${port}`, ollama })
    // A picture of the window is what explains a failure on a machine nobody can look at.
    if (testInfo.status !== testInfo.expectedStatus) {
      const path = testInfo.outputPath('window.png')
      await window.screenshot({ path }).catch(() => {})
    }
    await app.close()
    ollama.close()
    rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
  }
})

export { expect } from '@playwright/test'
