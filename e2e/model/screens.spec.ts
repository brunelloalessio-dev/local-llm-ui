// The real model with pictures of a window, the translator for two, a model that cannot see, and the search by meaning.
import type { ElectronApplication, Page } from '@playwright/test'
import { expect, test } from '../app'
import { ask, attach, finished, MODEL, newChat, paperPhoto, realSettings } from './real'

test.use({ extra: { settings: realSettings() } })

/** Draws a settings window with a list on the left. @param open the line that is open @param inside its content */
const settingsWindow = (window: Page, open: string, inside: string[]): Promise<string> =>
  window.evaluate(
    ({ open, inside }) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 1400, height: 900 })
      const pen = canvas.getContext('2d')!
      const box = (color: string, x: number, y: number, w: number, h: number) => {
        pen.fillStyle = color
        pen.fillRect(x, y, w, h)
      }
      const write = (text: string, x: number, y: number, color = '#111') => {
        pen.fillStyle = color
        pen.font = '30px Helvetica, Arial, sans-serif'
        pen.fillText(text, x, y)
      }
      box('#ffffff', 0, 0, 1400, 900)
      box('#e8e8ea', 0, 0, 400, 900)
      ;['Wi-Fi', 'Bluetooth', 'Rete', 'Notifiche', 'Suono', 'Generali', 'Aspetto', 'Sfondo', 'Batteria'].forEach(
        (line, index) => {
          if (line === open) box('#0a64ff', 16, 60 + index * 70, 368, 56)
          write(line, 40, 98 + index * 70, line === open ? '#fff' : '#111')
        }
      )
      write(open, 460, 90)
      inside.forEach((line, index) => {
        box('#f2f2f4', 450, 140 + index * 90, 860, 70)
        write(line, 480, 185 + index * 90)
      })
      return canvas.toDataURL('image/png')
    },
    { open, inside }
  )

/** Makes the system show one made-up window with this picture. */
const showWindow = (app: ElectronApplication, picture: string) =>
  app.evaluate(({ desktopCapturer, nativeImage, systemPreferences }, data) => {
    desktopCapturer.getSources = (async () => [
      { id: 'window:900001:0', name: 'Impostazioni di Sistema', thumbnail: nativeImage.createFromDataURL(data) }
    ]) as never
    systemPreferences.getMediaAccessStatus = (() => 'granted') as never
  }, picture)

test('123: the guide says where to click, then reads the window again', async ({ fioca }) => {
  test.skip(process.platform === 'linux', 'no window pictures on Linux')
  const { app, window } = fioca
  await newChat(window)
  await showWindow(app, await settingsWindow(window, 'Generali', ['Informazioni', 'Aggiornamento Software', 'Spazio']))
  await window.getByRole('button', { name: 'Allega', exact: true }).click()
  await window.getByRole('menuitem', { name: 'Fotografa una finestra…' }).click()
  await window
    .getByRole('dialog', { name: 'Quale finestra?' })
    .getByRole('button', { name: 'Impostazioni di Sistema' })
    .click()
  await expect(window.locator('#messaggio')).toBeFocused()
  const first = await ask(window, 'In questa finestra, dove clicco per cambiare lo sfondo?')
  expect(first.content).toMatch(/sfondo/i)
  await showWindow(app, await settingsWindow(window, 'Sfondo', ['Aggiungi foto…', 'Colori', 'Paesaggi']))
  await window.getByRole('button', { name: 'Fatto, e adesso?' }).click()
  const second = await finished(window, 'Fatto, e adesso?')
  expect(second.content).toMatch(/aggiungi foto|colori|paesaggi/i)
})

test('126: two people are translated, and no chat is left', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.keyboard.press('ControlOrMeta+k')
  await window.getByRole('combobox', { name: 'Cerca in tutta Fioca' }).fill('traduttore')
  await window.keyboard.press('Enter')
  const screen = window.getByRole('dialog', { name: 'Traduttore a due' })
  const near = screen.getByRole('region', { name: 'Metà in Italiano' })
  const far = screen.getByRole('region', { name: 'Metà in English' })
  const long = { timeout: 180_000 }
  for (const [mine, theirs, answer, back] of [
    ['Dov’è la stazione dei treni?', /station/i, 'Go straight on, then turn left.', /sinistra/i],
    ['Quanto costa il biglietto?', /ticket/i, 'Twelve euros, and children travel free.', /dodici|12/i],
    ['A che ora parte l’ultimo treno?', /last train/i, 'At ten past eleven.', /undici|23[:.]10|11[:.]10/i],
    ['Grazie mille, buona serata!', /thank/i, 'You are welcome, safe travels.', /prego|viaggio/i]
  ] as const) {
    await near.getByRole('textbox').fill(mine)
    await near.getByRole('textbox').press('Enter')
    await expect(far.getByText(theirs).last()).toBeVisible(long)
    await far.getByRole('textbox').fill(answer)
    await far.getByRole('textbox').press('Enter')
    await expect(near.getByText(back).last()).toBeVisible(long)
  }
  console.log(`» traduttore\n  ${(await screen.innerText()).replace(/\n+/g, '\n  ')}`)
  await window.keyboard.press('Escape')
  const kept = await window.evaluate(async () => JSON.stringify(await (globalThis as any).lume.getState()))
  expect(kept).not.toContain('stazione')
})

test.describe('a model that cannot see', () => {
  test.use({ extra: { settings: realSettings({}, 'qwen2.5-coder:14b') } })

  test('20: the text of a receipt is read for it, with the real figures', async ({ fioca }) => {
    test.skip(process.platform !== 'darwin', 'the text of a photo is read only on the Mac')
    const { window } = fioca
    await newChat(window)
    const lines = ['ALIMENTARI ROSSI', 'Via Garibaldi 4', '', 'Pane            3,20', 'Latte           1,75']
    const buffer = await paperPhoto(window, [...lines, 'Olio            9,90', '', 'TOTALE EURO    14,85'])
    await attach(window, 'Foto', [{ name: 'scontrino.png', mimeType: 'image/png', buffer }])
    await expect(window.getByAltText('Foto allegata')).toBeVisible()
    await window.locator('#messaggio').fill('Quanto ho speso in tutto, e quanto costa l’olio?')
    await window.getByRole('button', { name: 'Invia' }).click()
    await expect(window.getByText('Il modello non vede le foto: ne leggo il testo…')).toBeVisible()
    const saved = await finished(window, 'scontrino')
    // In words, or in the table of the expenses, whose total is added up by Fioca.
    expect(saved.content).toMatch(/9[,.]9/)
    await expect(window.getByText(/14,85/).last()).toBeVisible()
    await expect(window.getByText('"arguments"')).toHaveCount(0)
  })
})

test.describe('by meaning', () => {
  test.use({
    extra: {
      settings: realSettings(),
      chats: [
        {
          id: 'gatto',
          title: 'Il micio di zia',
          question: 'Il felino di zia Carla non mangia più le crocchette, che faccio?',
          daysAgo: 3,
          answer: { content: 'Prova l’umido e, se dura due giorni, sentite chi lo cura.' },
          fields: { model: MODEL }
        },
        {
          id: 'gomme',
          title: 'Cambio gomme',
          question: 'Quando si montano gli pneumatici invernali?',
          daysAgo: 5,
          answer: { content: 'Dal 15 novembre.' },
          fields: { model: MODEL }
        }
      ],
      projectDocuments: [
        {
          name: 'Polizza.pdf',
          text: '[pagina 1]\nCondizioni generali di polizza e definizioni.\n\n[pagina 2]\nDiritto di ripensamento: il contraente ha 14 giorni dalla sottoscrizione per recedere senza penali.\n\n[pagina 3]\nSinistri: la denuncia va fatta entro tre giorni.'
        }
      ]
    }
  })

  test('28, 106: a chat and a document are found with other words, without asking for it', async ({ fioca }) => {
    const { window } = fioca
    await expect(window.locator('#messaggio')).toBeEnabled()
    // ! Only if there is room for the small model beside the others in memory: `ollama stop` what is left of a trial.
    // The index is made on its own a few minutes after the start, while nobody is writing.
    await window.waitForTimeout(4 * 60_000)
    await newChat(window)
    const memory = await ask(window, 'Ti ricordi cosa avevamo detto del problema del gatto?')
    expect(memory.traces?.some((trace) => trace.name === 'cerca_ricordi')).toBe(true)
    expect(memory.content).toMatch(/umido|crocchette|zia|Carla/i)
    // With Web on it stops and asks before it opens the documents.
    await window.getByRole('button', { name: 'Ricerca web' }).click()
    const project = await ask(window, 'Guarda nei documenti: posso cambiare idea dopo aver firmato?')
    expect(project.traces?.some((trace) => trace.name === 'cerca_documenti')).toBe(true)
    expect(project.content).toMatch(/14|quattordici/)
  })
})
