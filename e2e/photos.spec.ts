// The photo tour: with made-up chats it opens the screens, in dark and light, in the window at
// 1000 px and on the phone page at 390 px, and saves the pictures in a folder git ignores.
// It only runs on demand: `E2E_FOTO=1 npx playwright test photos` (folder: `E2E_FOTO_DIR`,
// `foto-e2e` by default). It checks nothing: the pictures are for looking at.
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { devices, webkit, type Page } from '@playwright/test'
import { APPEARANCE_KEY } from '../src/shared/appearance'
import { expect, skipNews, test } from './app'
import { PHONE_SCENES, WINDOW_SCENES, type Scene } from './photoScenes'

const FOLDER = resolve(__dirname, '..', process.env.E2E_FOTO_DIR ?? 'foto-e2e')
const SCHEMES = [
  ['scuro', 'dark'],
  ['chiaro', 'light']
] as const

/** An event card with two appointments already at that time (C3) and three calendars (C1). */
const EVENT_CARD = {
  proposal: { title: 'Dentista', start: '2026-12-17 10:00', end: '2026-12-17 11:00', allDay: false, alert: 60 },
  state: 'proposed',
  overlaps: [
    { title: 'Riunione con il commercialista', from: '09:30', to: '10:30' },
    { title: 'Pranzo', from: '10:45', to: '12:00' }
  ],
  // The calendars the Mac offers (C1): the default first.
  calendars: [
    { id: 'casa', title: 'Casa', color: '#1badf8', default: true },
    { id: 'lavoro', title: 'Lavoro', color: '#cc73e1', default: false },
    { id: 'famiglia', title: 'Famiglia', color: '#63da38', default: false }
  ]
}

/** A card with three events (C4): one row with an overlap, the calendars of the first. */
const EVENT_LIST = [
  EVENT_CARD,
  {
    proposal: { title: 'Palestra con Marta', start: '2026-12-18 18:30', end: '2026-12-18 19:30', allDay: false },
    state: 'proposed'
  },
  {
    proposal: { title: 'Compleanno della nonna', start: '2026-12-20', end: '2026-12-20', allDay: true },
    state: 'proposed'
  }
]

test.skip(!process.env.E2E_FOTO, 'only with E2E_FOTO=1')

test.use({
  extra: {
    // The notice of chats back from a copy shows above the chat (S1).
    settings: {
      restoredFrom: '2026-12-14',
      // A project with its own model (P2).
      quaderni: [
        { id: 'personale', nome: 'Personale', nota: '' },
        { id: 'codice', nome: 'Codice', nota: '', model: 'altro:2b' }
      ]
    },
    chats: [
      { id: 'pane', title: 'Ricetta del pane', question: 'Come si fa il lievito madre?', daysAgo: 1 },
      {
        id: 'schema',
        title: 'Schema',
        question: 'Fammi uno schema del pane',
        daysAgo: 0,
        answer: {
          content: '```mermaid\nflowchart LR\n  A[Impasto] --> B{Lievita?}\n  B -->|sì| C[Forno]\n  B -->|no| A\n```'
        }
      },
      { id: 'viaggio', title: 'Viaggio a Lisbona', question: 'Cosa vedere in tre giorni?', daysAgo: 4 },
      {
        id: 'dentista',
        title: 'Dentista',
        question: 'Mettimi il dentista giovedì alle 10',
        daysAgo: 0,
        answer: { calendarEvent: EVENT_CARD }
      },
      {
        id: 'agenda',
        title: 'Agenda della settimana',
        question: 'Metti dentista, palestra e il compleanno della nonna',
        daysAgo: 0,
        answer: { calendarEvent: EVENT_LIST[0], moreEvents: EVENT_LIST.slice(1) }
      }
    ]
  }
})

/**
 * Opens each scene on a fresh page and photographs it in both colour schemes.
 *
 * @param page Window or phone page, already loaded.
 * @param scenes What to open and how.
 * @param where Name of the screen in the file name (`finestra`, `telefono`).
 */
async function photograph(page: Page, scenes: Scene[], where: string): Promise<void> {
  for (const scene of scenes) {
    for (const [name, scheme] of SCHEMES) {
      // The theme is a choice of the device, dark unless changed: it is set as a person would.
      await page.evaluate(
        ([key, theme]) => localStorage.setItem(key, JSON.stringify({ theme })),
        [APPEARANCE_KEY, scheme]
      )
      await page.emulateMedia({ reducedMotion: 'reduce' })
      // A scene may have left the page on its own address (/rapido): the next one starts from the home.
      if (page.url().endsWith('/rapido')) await page.goto(new URL('/', page.url()).href)
      else await page.reload()
      await expect(page.locator('#messaggio')).toBeVisible()
      await scene.open(page)
      // Sheets fade in: a still page is what a person would look at.
      await page.waitForTimeout(400)
      await page.screenshot({ path: `${FOLDER}/${scene.name}-${where}-${name}.png` })
    }
  }
}

test('photographs the screens in dark and light, in the window and on the phone', async ({ fioca }) => {
  test.setTimeout(300_000)
  mkdirSync(FOLDER, { recursive: true })
  await fioca.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1000, 720))
  // Two «Try» outcomes kept on this computer (M9).
  await fioca.window.evaluate(() =>
    localStorage.setItem(
      'lume-prove-modelli',
      JSON.stringify({
        'finto:1b': { right: 9, acceptable: 1, wrong: 0, total: 10, seconds: 4.2, at: Date.now() },
        'altro:2b': { right: 6, acceptable: 2, wrong: 2, total: 10, seconds: 1.8, at: Date.now() - 86_400_000 * 2 }
      })
    )
  )
  await photograph(fioca.window, WINDOW_SCENES, 'finestra')

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({
      ...devices['iPhone 15'],
      viewport: { width: 390, height: 844 },
      serviceWorkers: 'block'
    })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await photograph(phone, PHONE_SCENES, 'telefono')
  } finally {
    await browser.close()
  }
})
