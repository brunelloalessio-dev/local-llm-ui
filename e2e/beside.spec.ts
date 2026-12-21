// «Open to the side»: another chat in the panel beside the open one, and both can be written in.
import { expect, SEEDED_TITLE, test } from './app'

test.use({
  extra: {
    chats: [
      {
        id: 'orto',
        title: 'L’orto',
        question: 'Quando semino i pomodori?',
        daysAgo: 0,
        answer: { content: 'A marzo.' }
      },
      {
        id: 'conti',
        title: 'Conti',
        question: 'Segna il dentista',
        daysAgo: 0,
        answer: {
          calendarEvent: {
            proposal: {
              title: 'Dentista',
              start: '2026-12-23 15:00',
              end: '2026-12-23 16:00',
              allDay: false,
              alert: 15
            },
            state: 'proposed'
          }
        }
      }
    ]
  }
})

test('a chat opens to the side, both are written in, and it goes to the middle', async ({ fioca }) => {
  const { window, ollama } = fioca
  await window.setViewportSize({ width: 1200, height: 800 })
  await expect(window.locator('#messaggio')).toBeEnabled()
  const row = (title: string) => window.getByRole('listitem').filter({ hasText: title }).first()
  /** Opens a chat of the list to the side, from its menu. */
  const beside = async (title: string) => {
    await row(title).hover()
    await row(title).getByRole('button', { name: 'Azioni conversazione' }).click()
    await window.getByRole('menuitem', { name: 'Apri a lato' }).click()
  }
  await beside('L’orto')
  const panel = window.getByRole('complementary', { name: 'Chat a lato: L’orto' })
  await expect(panel.getByText('A marzo.')).toBeVisible()
  await expect(panel.getByText('Resta su questo computer')).toBeVisible()

  ollama.replies.push('In aprile, se fa freddo.')
  const box = panel.getByRole('textbox', { name: 'Messaggio nella chat a lato' })
  await box.fill('E in montagna?')
  await box.press('Enter')
  await expect(panel.getByText('In aprile, se fa freddo.')).toBeVisible()
  // The model got the messages of that chat, not those of the open one.
  expect(ollama.contexts.at(-1)).toContain('pomodori')
  expect(ollama.contexts.at(-1)).not.toContain('faro')
  // The open chat is still in the middle, on the computer too.
  const open = await window.evaluate(async () => {
    const page = globalThis as unknown as { lume: { getState: () => Promise<{ activeId: string }> } }
    return (await page.lume.getState()).activeId
  })
  expect(open).toBe('faro')
  ollama.replies.push('Con una lampada.')
  await window.locator('#messaggio').fill('E di notte?')
  await window.locator('#messaggio').press('Enter')
  await expect(window.getByText('Con una lampada.')).toBeVisible()
  await expect(panel.getByText('Con una lampada.')).toHaveCount(0)
  if (process.env.SHOT_FILE) await window.screenshot({ path: process.env.SHOT_FILE })

  // The open chat has no «to the side» of its own.
  await row(SEEDED_TITLE).hover()
  await row(SEEDED_TITLE).getByRole('button', { name: 'Azioni conversazione' }).click()
  await expect(window.getByRole('menuitem', { name: 'Rinomina' })).toBeVisible()
  await expect(window.getByRole('menuitem', { name: 'Apri a lato' })).toHaveCount(0)
  await window.keyboard.press('Escape')

  // Narrower there is no room for two: the panel goes, and comes back with the room.
  await window.setViewportSize({ width: 800, height: 800 })
  await expect(panel).toHaveCount(0)
  await window.setViewportSize({ width: 1200, height: 800 })
  await panel.getByRole('button', { name: 'Apri al centro' }).click()
  await expect(panel).toHaveCount(0)
  await expect(window.getByText('In aprile, se fa freddo.')).toBeVisible()

  // A chat with a card says to open it; closing the panel leaves the chat in the list.
  await beside('Conti')
  const cards = window.getByRole('complementary', { name: 'Chat a lato: Conti' })
  await expect(cards.getByRole('button', { name: 'C’è una scheda: apri la chat per usarla' })).toBeVisible()
  await cards.getByRole('button', { name: 'Chiudi il pannello' }).click()
  await expect(cards).toHaveCount(0)
  await expect(row('Conti')).toBeVisible()
})

test('a question the busy computer refuses goes back to the box of the panel', async ({ fioca }) => {
  const { app, window } = fioca
  await window.setViewportSize({ width: 1200, height: 800 })
  await expect(window.locator('#messaggio')).toBeEnabled()
  const row = window.getByRole('listitem').filter({ hasText: 'L’orto' }).first()
  await row.hover()
  await row.getByRole('button', { name: 'Azioni conversazione' }).click()
  await window.getByRole('menuitem', { name: 'Apri a lato' }).click()
  const panel = window.getByRole('complementary', { name: 'Chat a lato: L’orto' })
  // An automation started a moment before: the computer answers that it is busy.
  await app.evaluate(({ ipcMain }) => {
    ipcMain.removeAllListeners('chat:start')
    ipcMain.on('chat:start', (event, request: { conversationId: string; assistantId: string }) =>
      event.sender.send('chat:event', {
        type: 'error',
        conversationId: request.conversationId,
        messageId: request.assistantId,
        message: 'Sto già rispondendo.',
        occupato: true
      })
    )
  })
  const box = panel.getByRole('textbox', { name: 'Messaggio nella chat a lato' })
  await box.fill('E in montagna?')
  await box.press('Enter')
  await expect(box).toHaveValue('E in montagna?')
  // The message box of the chat in the middle is not touched, and nothing was added to the panel.
  await expect(window.locator('#messaggio')).toHaveValue('')
  await expect(panel.locator('[data-bolla]')).toHaveCount(1)
})

test('a chat dragged to the right edge, or clicked with the command key, opens to the side and takes a photo', async ({
  fioca
}) => {
  const { window, ollama } = fioca
  await window.setViewportSize({ width: 1200, height: 800 })
  await expect(window.locator('#messaggio')).toBeEnabled()
  const row = window.getByRole('listitem').filter({ hasText: 'L’orto' }).first()
  const from = (await row.boundingBox())!
  await window.mouse.move(from.x + 60, from.y + 15)
  await window.mouse.down()
  await window.mouse.move(from.x + 90, from.y + 30, { steps: 3 })
  const edge = window.getByTestId('beside-drop')
  await expect(edge).toBeVisible()
  const to = (await edge.boundingBox())!
  await window.mouse.move(to.x + 100, to.y + 200, { steps: 5 })
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/beside-drop.png` })
  await window.mouse.up()
  const panel = window.getByRole('complementary', { name: 'Chat a lato: L’orto' })
  await expect(panel.getByText('A marzo.')).toBeVisible()
  await expect(edge).toHaveCount(0)

  // A photo and a document go with the message of the panel, and the box of the open chat stays empty.
  const pixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4fyYNAAT/AjICkaCbAAAAAElFTkSuQmCC'
  /** Attaches a file from the menu of the panel. */
  const attach = async (entry: string, file: { name: string; mimeType: string; buffer: Buffer }) => {
    await panel.getByRole('button', { name: 'Allega' }).click()
    const chooser = window.waitForEvent('filechooser')
    await window.getByRole('menuitem', { name: entry, exact: true }).click()
    await (await chooser).setFiles(file)
  }
  await attach('Foto', { name: 'seme.png', mimeType: 'image/png', buffer: Buffer.from(pixel, 'base64') })
  await expect(panel.getByAltText('Foto allegata')).toBeVisible()
  await attach('Documento', { name: 'orto.txt', mimeType: 'text/plain', buffer: Buffer.from('Semina a luna calante') })
  await expect(panel.getByText('orto.txt')).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/beside-attach.png` })
  ollama.replies.push('È un seme di pomodoro.')
  await panel.getByRole('button', { name: 'Invia' }).click()
  await expect(panel.getByText('È un seme di pomodoro.')).toBeVisible()
  expect(ollama.contexts.at(-1)).toContain('luna calante')
  await expect(panel.getByAltText('Foto allegata')).toHaveCount(0)

  await panel.getByRole('button', { name: 'Chiudi il pannello' }).click()
  await window
    .getByRole('listitem')
    .filter({ hasText: 'Conti' })
    .first()
    .getByRole('button', { name: 'Conti' })
    .click({ modifiers: ['ControlOrMeta'] })
  await expect(window.getByRole('complementary', { name: 'Chat a lato: Conti' })).toBeVisible()
})

test('with two chats side by side the message box keeps its buttons on one line, and the tooltip says their name', async ({
  fioca
}) => {
  const { window } = fioca
  await window.setViewportSize({ width: 1100, height: 800 })
  await expect(window.locator('#messaggio')).toBeEnabled()
  const web = window.getByRole('button', { name: 'Ricerca web' })
  await expect(web).toHaveText('Web')
  await expect(web.getByText('Web')).toBeVisible()
  const row = window.getByRole('listitem').filter({ hasText: 'L’orto' }).first()
  await row.hover()
  await row.getByRole('button', { name: 'Azioni conversazione' }).click()
  await window.getByRole('menuitem', { name: 'Apri a lato' }).click()
  await expect(window.getByRole('complementary', { name: 'Chat a lato: L’orto' })).toBeVisible()

  await expect(web.getByText('Web')).toBeHidden()
  const middle = async (name: string) => {
    const box = (await window.getByRole('button', { name, exact: true }).first().boundingBox())!
    return Math.round(box.y + box.height / 2)
  }
  const send = await middle('Invia')
  for (const name of ['Allega', 'Modalità', 'Ricerca web', 'Ragionamento', 'Piano prima'])
    expect(Math.abs((await middle(name)) - send), name).toBeLessThanOrEqual(1)
  await web.hover()
  await expect(window.getByRole('tooltip')).toContainText('Ricerca web')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/beside-one-line.png` })
})
