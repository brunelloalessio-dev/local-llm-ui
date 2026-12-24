// «Interrogami a voce»: the cards of today read and answered aloud. ! The voice and the ears are made up here: a test
// must neither speak from the speakers of who is at the computer, nor open the microphone.
import type { ElectronApplication, Page } from '@playwright/test'
import { expect, openEntry, test } from './app'

test.use({
  extra: {
    chats: [
      {
        id: 'storia',
        title: 'Storia',
        question: 'Fammi delle schede',
        daysAgo: 0,
        answer: {
          studyCards: [
            { question: 'Quando fu la pace di Westfalia?', answer: 'Nel 1648, a Münster' },
            { question: 'Chi scrisse il Principe?', answer: 'Niccolò Machiavelli' }
          ]
        }
      }
    ]
  }
})

/** Makes the voice silent and quick, and keeps what it would have said. */
const quietVoice = (window: Page) =>
  window.evaluate(() => {
    const page = globalThis as any
    page.spoken = []
    page.speechSynthesis.speak = (piece: any) => {
      page.spoken.push(piece.text)
      setTimeout(() => {
        piece.onstart?.(new Event('start'))
        piece.onend?.(new Event('end'))
      }, 30)
    }
  })

/** Puts made-up ears in place of the program that listens; `say` is what they hear next. */
async function ears(app: ElectronApplication) {
  await app.evaluate(({ ipcMain, BrowserWindow }) => {
    const main = globalThis as any
    main.listening = 0
    ipcMain.removeHandler('voice:start')
    ipcMain.handle('voice:start', () => {
      main.listening += 1
      return true
    })
    main.say = (words: string) => BrowserWindow.getAllWindows()[0].webContents.send('voice:text', words)
  })
  let turn = 0
  return async (words: string) => {
    turn += 1
    await expect.poll(() => app.evaluate(() => (globalThis as any).listening)).toBeGreaterThanOrEqual(turn)
    await app.evaluate((_, said) => (globalThis as any).say(said), words)
  }
}

test('a round by voice: the answer is checked, judged and remembered', async ({ fioca }) => {
  test.skip(process.platform !== 'darwin', 'the ears are those of the Mac')
  const { app, window, ollama } = fioca
  await quietVoice(window)
  const say = await ears(app)
  await openEntry(window, 'Carte di oggi')
  await window.getByRole('button', { name: 'Interrogami a voce' }).click()
  const screen = window.getByRole('dialog', { name: 'Interrogami a voce' })
  await expect(screen.getByText('Quando fu la pace di Westfalia?')).toBeVisible()
  await say('Nel milleseicentoquarantotto')
  await expect(screen.getByText('Mancava: Münster')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/quiz.png` })
  // Something else is not a verdict: it says the words it waits for.
  await say('Mah, più o meno')
  await say('Da ripassare')

  await expect(screen.getByText('Chi scrisse il Principe?')).toBeVisible()
  // The buttons do the same as the words.
  await screen.getByRole('button', { name: 'Mostra la risposta' }).click()
  await expect(screen.getByText('Niccolò Machiavelli')).toBeVisible()
  await screen.getByRole('button', { name: 'La sapevo' }).click()
  await expect(screen.getByText('Fatto: ne sapevi 1 su 2.')).toBeVisible()
  await expect(screen.getByRole('button', { name: 'Ripassa quella sbagliata' })).toBeVisible()
  await screen.getByRole('button', { name: 'Chiudi' }).click()
  await expect(window.getByRole('dialog', { name: 'Carte di oggi' }).getByText(/Per oggi hai finito/)).toBeVisible()
  const spoken = await window.evaluate(() => (globalThis as any).spoken.join(' '))
  expect(spoken).toContain('Quando fu la pace di Westfalia?')
  expect(spoken).toContain('La risposta: Nel 1648')
  // The model has nothing to do with it.
  expect(ollama.questions).toHaveLength(0)
})
