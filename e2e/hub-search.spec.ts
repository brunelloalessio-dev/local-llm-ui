// The Hugging Face search of «Scarica un modello», against a fake Hugging Face on this computer.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { expect, test } from './app'

let hub: Server
let asked = ''

test.beforeAll(async () => {
  hub = createServer((request, response) => {
    asked = request.url ?? ''
    response.setHeader('content-type', 'application/json')
    response.end(
      JSON.stringify([
        { id: 'Qwen/Qwen3-8B-GGUF', tags: ['gguf'], gguf: { total: 8e9 } },
        { id: 'acme/no-size-GGUF', tags: ['gguf'] },
        { id: 'acme/not-gguf', tags: ['safetensors'] }
      ])
    )
  })
  await new Promise<void>((done) => hub.listen(0, '127.0.0.1', done))
  process.env.FIOCA_HUB_URL = `http://127.0.0.1:${(hub.address() as AddressInfo).port}`
})
test.afterAll(() => {
  delete process.env.FIOCA_HUB_URL
  hub.close()
})

test('a search lists the GGUF models with a guessed size, and says where the text goes', async ({ fioca }) => {
  const { window } = fioca
  await window.getByRole('button', { name: 'Modello' }).click()
  await window.getByRole('menuitem', { name: 'Scarica un modello…' }).click()
  const sheet = window.getByRole('dialog', { name: 'Scarica un modello' })
  await expect(sheet.getByText('il testo cercato esce da questo computer')).toBeVisible()
  await sheet.getByLabel('Cerca su Hugging Face').fill('qwen3')
  await expect(sheet.getByText('Qwen/Qwen3-8B-GGUF')).toBeVisible()
  await expect(sheet.getByText(/~4,8 GB/)).toBeVisible()
  await expect(sheet.getByText('grandezza non nota')).toBeVisible()
  await expect(sheet.getByText('not-gguf')).toBeHidden()
  expect(asked).toContain('search=qwen3')
  // The suggested list is replaced while a search is on, and comes back when the field is empty.
  await expect(sheet.getByText('gemma4:e2b-it-qat')).toBeHidden()
  await sheet.getByLabel('Cerca su Hugging Face').fill('')
  await expect(sheet.getByText('gemma4:e2b-it-qat')).toBeVisible()
})
