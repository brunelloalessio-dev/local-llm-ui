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

/**
 * Makes the voice silent and quick, keeps what it would have said, and refuses the microphone. With `page.slow` a piece
 * never ends by itself: `page.talking` says whether one is being read.
 */
const quietVoice = (window: Page) =>
  window.evaluate(() => {
    const page = globalThis as any
    page.spoken = []
    page.slow = false
    page.talking = false
    page.microphone = 0
    page.navigator.mediaDevices.getUserMedia = () => {
      page.microphone += 1
      return Promise.reject(new Error('refused by the test'))
    }
    Object.defineProperty(page.speechSynthesis, 'speaking', { get: () => page.talking })
    page.speechSynthesis.cancel = () => {
      page.talking = false
    }
    page.speechSynthesis.speak = (piece: any) => {
      page.spoken.push(piece.text)
      page.talking = true
      setTimeout(() => {
        piece.onstart?.(new Event('start'))
        if (page.slow) return
        page.talking = false
        piece.onend?.(new Event('end'))
      }, 30)
    }
  })

/** Puts made-up ears in place of the program that listens; `say` is what they hear next. */
async function ears(app: ElectronApplication) {
  await app.evaluate(({ ipcMain, BrowserWindow }) => {
    const main = globalThis as any
    main.listening = 0
    main.open = false
    ipcMain.on('voice:stop', () => {
      main.open = false
    })
    ipcMain.removeHandler('voice:start')
    ipcMain.handle('voice:start', () => {
      main.listening += 1
      main.open = true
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

/** Whether the voice is reading, and whether the ears are open. */
const alive = async (app: ElectronApplication, window: Page) => ({
  talking: await window.evaluate(() => (globalThis as any).talking as boolean),
  open: await app.evaluate(() => (globalThis as any).open as boolean)
})

/** Makes the reading of the next pieces last until it is cut, or be quick again. */
const slow = (window: Page, value: boolean) =>
  window.evaluate((on) => {
    ;(globalThis as any).slow = on
  }, value)

/** Puts the lock screen up, or takes it away, as the computer does. */
const veil = (app: ElectronApplication, up: boolean) =>
  app.evaluate(
    ({ BrowserWindow }, value) => BrowserWindow.getAllWindows()[0].webContents.send('lock:changed', value),
    up
  )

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
  // One was known and one was not: the computer says how many are back.
  await expect(screen.getByText('Domani ne torna una.')).toBeVisible()
  await screen.getByRole('button', { name: 'Chiudi' }).click()
  await expect(window.getByRole('dialog', { name: 'Carte di oggi' }).getByText(/Per oggi hai finito/)).toBeVisible()
  const spoken = await window.evaluate(() => (globalThis as any).spoken.join(' '))
  expect(spoken).toContain('Quando fu la pace di Westfalia?')
  expect(spoken).toContain('La risposta: Nel 1648')
  // What asked for the microphone was the made-up one.
  expect(await window.evaluate(() => (globalThis as any).microphone)).toBeGreaterThan(0)
  // The model has nothing to do with it.
  expect(ollama.questions).toHaveLength(0)
})

test('one deck from under its answer: a failed saving is said, a reading is cut, closing leaves nothing on', async ({
  fioca
}) => {
  test.skip(process.platform !== 'darwin', 'the ears are those of the Mac')
  const { app, window, ollama } = fioca
  await quietVoice(window)
  const say = await ears(app)
  // The computer refuses the answers as long as `broken` is on.
  await app.evaluate(({ ipcMain }) => {
    const main = globalThis as any
    main.broken = true
    const real = (ipcMain as any)._invokeHandlers.get('operazione')
    ipcMain.removeHandler('operazione')
    ipcMain.handle('operazione', (event, name, body) => {
      if (name === 'rispondiCarta' && main.broken) throw new Error('made up')
      return real(event, name, body)
    })
  })
  await window
    .getByRole('button', { name: /Storia/ })
    .first()
    .click()
  const card = window.locator('.answer-card')
  await expect(card.getByText('Quando fu la pace di Westfalia?')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/quiz-deck-card.png` })
  await card.getByRole('button', { name: 'Interrogami a voce' }).click()
  const screen = window.getByRole('dialog', { name: 'Interrogami a voce' })
  await expect(screen.getByText('Schede di studio · 1 di 2')).toBeVisible()
  await say('Nel 1648 a Münster')
  await expect(screen.getByText('Giusto, c’era tutto l’essenziale.')).toBeVisible()
  await say('La sapevo')
  await expect(screen.getByText(/la risposta non è salvata/)).toBeVisible()
  // Not deaf: the same words, once the computer is back, are heard and kept.
  await app.evaluate(() => {
    ;(globalThis as any).broken = false
  })
  await say('La sapevo')
  await expect(screen.getByText('Chi scrisse il Principe?')).toBeVisible()
  await expect(screen.getByText(/la risposta non è salvata/)).toHaveCount(0)
  await expect(screen.getByText('«La sapevo»')).toHaveCount(0)

  // A long reading is cut by its button, and then it listens. Nothing was said: nothing was right.
  await expect.poll(async () => (await alive(app, window)).open).toBe(true)
  await slow(window, true)
  await screen.getByRole('button', { name: 'Mostra la risposta' }).click()
  await expect.poll(() => alive(app, window)).toEqual({ talking: true, open: false })
  await expect(screen.getByText(/Giusto/)).toHaveCount(0)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/quiz-deck-reading.png` })
  await screen.getByRole('button', { name: 'Salta la lettura' }).click()
  await expect.poll(() => alive(app, window)).toEqual({ talking: false, open: true })
  await expect(screen.getByRole('button', { name: 'Salta la lettura' })).toHaveCount(0)

  // Closed while it listens, then while it speaks: nothing stays on, and the card is where the voice left it.
  await screen.getByRole('button', { name: 'Ferma' }).click()
  await expect(screen).toBeHidden()
  await expect.poll(() => alive(app, window)).toEqual({ talking: false, open: false })
  await expect(card.getByText('2 di 2')).toBeVisible()
  await card.getByRole('button', { name: 'Interrogami a voce' }).click()
  await expect.poll(() => alive(app, window)).toEqual({ talking: true, open: false })
  // Under the lock screen there is no voice either; opened again, the question is read again.
  await veil(app, true)
  await expect(screen).toBeHidden()
  await expect.poll(() => alive(app, window)).toEqual({ talking: false, open: false })
  await veil(app, false)
  await expect.poll(() => alive(app, window)).toEqual({ talking: true, open: false })
  await screen.getByRole('button', { name: 'Salta la lettura' }).click()
  await expect.poll(() => alive(app, window)).toEqual({ talking: false, open: true })
  await veil(app, true)
  await expect.poll(() => alive(app, window)).toEqual({ talking: false, open: false })
  await veil(app, false)
  await expect.poll(() => alive(app, window)).toEqual({ talking: false, open: true })
  await screen.getByRole('button', { name: 'Mostra la risposta' }).click()
  await expect.poll(() => alive(app, window)).toEqual({ talking: true, open: false })
  await window.keyboard.press('Escape')
  await expect(screen).toBeHidden()
  await expect.poll(() => alive(app, window)).toEqual({ talking: false, open: false })

  expect(ollama.questions).toHaveLength(0)
})

test('after three phrases it did not understand it stops listening on that card, and the buttons stay', async ({
  fioca
}) => {
  test.skip(process.platform !== 'darwin', 'the ears are those of the Mac')
  const { app, window } = fioca
  await quietVoice(window)
  const say = await ears(app)
  await openEntry(window, 'Carte di oggi')
  await window.getByRole('button', { name: 'Interrogami a voce' }).click()
  const screen = window.getByRole('dialog', { name: 'Interrogami a voce' })
  await say('Nel 1648 a Münster')
  await expect(screen.getByText('Giusto, c’era tutto l’essenziale.')).toBeVisible()
  for (const words of ['Mah', 'Più o meno', 'Passami il sale']) await say(words)
  await expect(screen.getByText('Non ho capito: usa i tasti qui sotto.')).toBeVisible()
  await expect.poll(async () => (await alive(app, window)).open).toBe(false)
  await screen.getByRole('button', { name: 'La sapevo' }).click()
  await expect(screen.getByText('Chi scrisse il Principe?')).toBeVisible()
})
