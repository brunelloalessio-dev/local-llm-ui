// Opens a copy of Fioca for a test: made-up data in a temporary folder, its own port, a fake Ollama.
// The real chats and the installed app are never touched.
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { _electron, test as base, type ElectronApplication, type Page } from '@playwright/test'
import { NEWS_EDITION, NEWS_KEY } from '../src/shared/whatsNew'
import { FAKE_MODEL, startFakeOllama } from './fakeOllama'

/** The title of the made-up chat that is open when the app starts. */
export const SEEDED_TITLE = 'Il faro'

/** A second made-up chat, for the tests that need more than one. */
type SeededChat = {
  id: string
  title: string
  question: string
  daysAgo: number
  /** Fields of the answer, such as a card the model proposed. */
  answer?: Record<string, unknown>
  /** Fields of the chat itself, such as the automation that wrote it. */
  fields?: Record<string, unknown>
}
/** A document of a project, and what is known of it for the dossier. */
type SeededDocument = { name: string; text: string; project?: string; facts?: Record<string, unknown> }
/** What a test can add to the starting data, with `test.use({ extra: … })`. */
export type Extra = {
  chats?: SeededChat[]
  retentionDays?: number
  firstStart?: boolean
  language?: 'it' | 'en'
  news?: boolean
  /** Title of a page already read, long enough that its text leaves the context at startup. */
  droppedPage?: string
  /** The Calendar switch is on, and the open chat has Web on. */
  calendar?: boolean
  /** The Reminders switch is on, and the open chat has Web on. */
  reminders?: boolean
  /** Other settings to start with. */
  settings?: Record<string, unknown>
  /** The memory the computer says it has free, in bytes; with it, no model is loaded. */
  freeMemory?: number
  /** Start from a data file of an old version, from test/fixtures/old-data, instead of the made-up chats. */
  oldData?: string
  /** Documents of a project («personale» unless named), with their text, as «Documenti del progetto» keeps them. */
  projectDocuments?: SeededDocument[]
  /** Automations already saved, as the data file keeps them. */
  automations?: Record<string, unknown>[]
}

/** What a test receives. */
type Fioca = {
  /** The running app, to look at what is outside the page, such as the menu. */
  app: ElectronApplication
  window: Page
  /** The page the app serves to phones and other computers. */
  address: string
  /** The fake model: what reached it, and how it answers. */
  ollama: Awaited<ReturnType<typeof startFakeOllama>>
}

/**
 * Finds a port nobody is using, with the one after it, which is for the paired computers.
 * ! Below those the system hands out by itself: the next fake model would take the one after.
 *
 * @returns the port number
 */
async function freePort(): Promise<number> {
  const port = 20_000 + 2 * Math.floor(Math.random() * 5000)
  const free = async (number: number) => {
    const server = createServer()
    const listening = await new Promise<boolean>((done) => {
      server.once('error', () => done(false))
      server.listen(number, '127.0.0.1', () => done(true))
    })
    if (listening) await new Promise((closed) => server.close(closed))
    return listening
  }
  return (await free(port)) && (await free(port + 1)) ? port : freePort()
}

/**
 * Writes the data the copy starts from, in the shape the app saves on disk.
 *
 * @param folder Empty folder that becomes the data folder.
 * @param ollamaUrl Address of the fake Ollama.
 * @param extra Chats and settings a test adds.
 */
function seed(folder: string, ollamaUrl: string, extra: Extra): void {
  if (extra.oldData) return seedOld(folder, ollamaUrl, extra.oldData)
  const time = Date.now()
  const turn = [
    { role: 'user', content: 'Come funziona un faro?' },
    { role: 'assistant', content: 'Una lente raccoglie la luce della lampada in un fascio.' }
  ]
  // Long enough for compactPages to replace it at startup, which is what the memory warning looks at.
  const readPage = extra.droppedPage
    ? [
        {
          role: 'tool',
          tool_name: 'fetch_page',
          content: JSON.stringify({
            title: extra.droppedPage,
            url: 'https://esempio.test/pagina',
            content: 'x'.repeat(400)
          })
        }
      ]
    : []
  const others = (extra.chats ?? []).map((chat) => {
    const when = time - chat.daysAgo * 86_400_000
    const messages = [
      { role: 'user', content: chat.question },
      { role: 'assistant', content: 'Va bene.', ...chat.answer }
    ]
    return {
      id: chat.id,
      title: chat.title,
      mode: 'chat',
      model: FAKE_MODEL,
      webSearch: false,
      createdAt: when,
      updatedAt: when,
      quadernoId: 'personale',
      messages: messages.map((message, i) => ({ id: `${chat.id}-${i}`, ...message })),
      transcript: messages,
      ...chat.fields
    }
  })
  const data = {
    // ! soloMac keeps the test copy off the home network.
    settings: {
      ollamaUrl,
      model: FAKE_MODEL,
      soloMac: true,
      lingua: extra.language ?? 'it',
      // A Mac reads calendarOn. Other computers treat a saved address as the switch.
      ...(extra.calendar && { calendarOn: true, calendarUrl: 'https://calendar.example/a.ics' }),
      ...(extra.reminders && { remindersOn: true }),
      ...(extra.retentionDays !== undefined && { retentionDays: extra.retentionDays }),
      ...extra.settings
    },
    conversations: [
      {
        id: 'faro',
        title: SEEDED_TITLE,
        mode: 'chat',
        model: FAKE_MODEL,
        webSearch: Boolean(extra.droppedPage) || Boolean(extra.calendar) || Boolean(extra.reminders),
        createdAt: time,
        updatedAt: time,
        quadernoId: 'personale',
        messages: turn.map((message, i) => ({ id: `faro-${i}`, ...message })),
        transcript: [...turn, ...readPage]
      },
      ...others
    ],
    activeId: 'faro',
    ...(extra.automations && { automazioni: extra.automations })
  }
  // Someone who has just installed: no chats yet and the two first questions still to answer.
  const fresh = { daScegliere: true, settings: data.settings, conversations: [] }
  writeFileSync(join(folder, 'dati.json'), JSON.stringify(extra.firstStart ? fresh : data))
  if (extra.projectDocuments) seedDocuments(folder, extra.projectDocuments)
}

/**
 * Writes the documents of the projects where the app keeps them: one file per project,
 * named by a hash of its id, in clear because the test copy has no encryption.
 *
 * @param folder The data folder of the copy.
 * @param documents Name and text of each document.
 */
function seedDocuments(folder: string, documents: SeededDocument[]): void {
  const place = join(folder, 'project-documents')
  mkdirSync(place, { recursive: true })
  for (const id of new Set(documents.map(({ project = 'personale' }) => project))) {
    const file = `${createHash('sha256').update(id).digest('hex').slice(0, 32)}.json`
    const stored = documents
      .filter(({ project = 'personale' }) => project === id)
      .map(({ project: _of, ...doc }, index) => ({ id: `doc-${index}`, addedAt: Date.now(), ...doc }))
    writeFileSync(join(place, file), JSON.stringify({ documents: stored }))
  }
}

/**
 * Writes an old version's data file as it is, but pointed at the fake model and kept off the home network.
 * Every chat is from the last hours, so the 30 days kept by old data do not send it to the bin.
 *
 * @param folder Empty folder that becomes the data folder.
 * @param ollamaUrl Address of the fake Ollama.
 * @param name A file in test/fixtures/old-data.
 */
function seedOld(folder: string, ollamaUrl: string, name: string): void {
  const old = JSON.parse(readFileSync(resolve(__dirname, '..', 'test', 'fixtures', 'old-data', name), 'utf8'))
  old.settings = { ...old.settings, ollamaUrl, defaultModel: FAKE_MODEL, soloMac: true }
  old.conversations.forEach((chat: { model: string; createdAt: number; updatedAt: number }, place: number) => {
    chat.model = FAKE_MODEL
    chat.createdAt = Date.now() - (place + 1) * 3_600_000
    chat.updatedAt = chat.createdAt
  })
  writeFileSync(join(folder, 'dati.json'), JSON.stringify(old))
}

/**
 * Starts the built app on a data folder.
 *
 * @param folder Data folder of the copy.
 * @param port Port of its web page.
 * @param freeMemory Free memory to report, in bytes, or nothing for the real one.
 * @returns the running app
 */
function launch(folder: string, port: number, freeMemory?: number): Promise<ElectronApplication> {
  const env = { ...process.env, LUME_DATI: folder, LUME_PORTA: String(port) } as Record<string, string>
  if (freeMemory) env.LUME_MEMORIA_LIBERA = String(freeMemory)
  // The window is never shown: a local run lets the person keep working.
  // `E2E_FOCUS=1` shows it again, to watch a test.
  // ! On GitHub it is shown on Linux and Windows: nobody is at that computer, and there a window never shown gets one
  // ! frame a second, so every click waited a second or two (2 minutes became 30, and tests timed out). A Mac draws a
  // ! hidden window at full speed, and the screen of GitHub's Macs is smaller than the window: shown, it was squeezed.
  const showIt = process.env.E2E_FOCUS || (process.env.CI && process.platform !== 'darwin')
  if (!showIt) env.LUME_NO_FOCUS = '1'
  // Set by some editors: Electron would start as plain Node.
  delete env.ELECTRON_RUN_AS_NODE
  // The Linux machines of GitHub do not allow the Chromium sandbox.
  const args = process.platform === 'linux' && process.env.CI ? ['--no-sandbox', '.'] : ['.']
  return _electron.launch({ args, cwd: resolve(__dirname, '..'), env })
}

/**
 * Moves the test window to a second screen, if there is one, so a run does not cover what the person
 * at the computer is doing. With one screen, or with `E2E_SCREEN=main`, nothing changes.
 *
 * @param app The running app.
 */
async function moveToSecondScreen(app: ElectronApplication): Promise<void> {
  if (process.env.E2E_SCREEN === 'main') return
  await app
    .evaluate(({ BrowserWindow, screen }) => {
      const other = screen.getAllDisplays().find((display) => display.id !== screen.getPrimaryDisplay().id)
      const win = BrowserWindow.getAllWindows()[0]
      if (!other || !win) return
      const { x, y, width, height } = other.workArea
      const size = win.getBounds()
      win.setBounds({
        x: x + Math.max(0, Math.round((width - size.width) / 2)),
        y: y + Math.max(0, Math.round((height - size.height) / 2)),
        width: Math.min(size.width, width),
        height: Math.min(size.height, height)
      })
    })
    .catch(() => {})
}

/**
 * Marks the news as already seen, so that sheet does not cover what a test looks at.
 *
 * @param page Window or phone page, before or after it has loaded.
 */
export async function skipNews(page: Page): Promise<void> {
  await page.addInitScript(([key, edition]) => localStorage.setItem(key, edition), [NEWS_KEY, NEWS_EDITION])
}

/**
 * Opens an entry of the sidebar that is in the «More» menu.
 *
 * @param page Window or phone page, with the sidebar in sight.
 * @param name The entry, as it is written.
 * @param more The row of the menu, in the language of the page.
 */
export async function openEntry(page: Page, name: string, more = 'Altro'): Promise<void> {
  // The answers have an «Altro» of theirs, after this one.
  await page
    .getByRole('button', { name: new RegExp(`^${more}`) })
    .first()
    .click()
  await page.getByRole('menuitem', { name }).click()
  // The sheet opens once the menu is gone: a key pressed before would reach neither.
  await page.getByRole('dialog').first().waitFor()
}

/**
 * Opens a whole copy: its own data folder, its own port, its own fake model.
 *
 * @param extra what the test adds to the starting data
 * @returns the copy, and `close`, which takes everything away
 */
export async function openCopy(extra: Extra): Promise<Fioca & { close: () => Promise<void> }> {
  const folder = mkdtempSync(join(tmpdir(), 'lume-e2e-'))
  const ollama = await startFakeOllama(Boolean(extra.freeMemory))
  const port = await freePort()
  seed(folder, ollama.url, extra)
  const app = await launch(folder, port, extra.freeMemory)
  const window = await app.firstWindow()
  await moveToSecondScreen(app)
  if (!extra.news && !extra.firstStart) {
    await skipNews(window)
    await window.reload()
  }
  const close = async () => {
    await app.close()
    ollama.close()
    rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
  }
  return { app, window, address: `http://127.0.0.1:${port}`, ollama, close }
}

export const test = base.extend<{ extra: Extra; fioca: Fioca }>({
  extra: [{}, { option: true }],
  fioca: async ({ extra }, use, testInfo) => {
    const { close, ...copy } = await openCopy(extra)
    await use(copy)
    // A picture of the window is what explains a failure on a machine nobody can look at.
    if (testInfo.status !== testInfo.expectedStatus) {
      const path = testInfo.outputPath('window.png')
      await copy.window.screenshot({ path }).catch(() => {})
    }
    await close()
  }
})

export { expect } from '@playwright/test'
