// «Send to Fioca»: a shortcut of the iPhone posts one file as it is, and shows the text that comes back.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from '@playwright/test'
import { expect, test } from './app'
import { FAKE_MODEL, FAKE_REPLY } from './fakeOllama'

/** A file of the fixtures. */
const file = (name: string) => readFileSync(join(__dirname, '..', 'test', 'fixtures', name))

/** The copy of the test names no model for new chats: here it does. */
const ready = async (window: Page) => {
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.evaluate((model) => (globalThis as any).lume.saveSettings({ defaultModel: model }), FAKE_MODEL)
}

/** Posts a file with nothing but its bytes, as the shortcut does. */
const send = async (address: string, data: Buffer) =>
  (await fetch(`${address}/api/send`, { method: 'POST', body: new Uint8Array(data) })).json()

/** The size of the photo kept in a chat, and the colour near its top and its bottom. */
const kept = (window: Page, chatId: string) =>
  window.evaluate(async (id) => {
    const { conversations } = await (globalThis as any).lume.getState()
    const chat = conversations.find((one: any) => one.id === id)
    const picture = new Image()
    picture.src = chat.messages[0].image
    await picture.decode()
    const canvas = new OffscreenCanvas(picture.width, picture.height)
    const pen = canvas.getContext('2d')!
    pen.drawImage(picture, 0, 0)
    const colour = (y: number) => {
      const [red, , blue] = pen.getImageData(picture.width / 2, y, 1, 1).data
      return red > blue ? 'red' : 'blue'
    }
    return [picture.width, picture.height, colour(20), colour(picture.height - 20)]
  }, chatId)

test('a photo taken upright reaches the model upright, and the answer goes back to the phone', async ({ fioca }) => {
  const { window, address, ollama } = fioca
  await ready(window)
  // The iPhone keeps the photo lying down, with a note beside it. Its own format opens only on a Mac.
  for (const name of ['held.jpg', ...(process.platform === 'darwin' ? ['held.heic'] : [])]) {
    const answer = await send(address, file(name))
    expect(answer, name).toMatchObject({ ok: true, answer: FAKE_REPLY })
    expect(await kept(window, answer.chatId), name).toEqual([400, 600, 'red', 'blue'])
    expect(ollama.asked.at(-1)?.images, name).toBe(1)
  }
  // The chat open in the window stays in front.
  await expect(window.getByText('Come funziona un faro?')).toBeVisible()
})

test('a document is summed up in its own chat; what is not a file says so', async ({ fioca }) => {
  const { window, address, ollama } = fioca
  await ready(window)
  const answer = await send(address, Buffer.from('Verbale: si ripara il tetto entro marzo.'))
  expect(answer).toMatchObject({ ok: true, answer: FAKE_REPLY })
  expect(ollama.contexts.at(-1)).toContain('si ripara il tetto')
  expect(await send(address, Buffer.from([0, 1, 2, 3]))).toMatchObject({ ok: false })
  expect(await send(address, Buffer.alloc(21 * 1024 * 1024))).toMatchObject({ ok: false })
  // Another site cannot use it, even with a plain file.
  const elsewhere = await fetch(`${address}/api/send`, {
    method: 'POST',
    body: 'ciao',
    headers: { origin: 'https://sito.example' }
  })
  expect(elsewhere.status).toBe(403)
})
