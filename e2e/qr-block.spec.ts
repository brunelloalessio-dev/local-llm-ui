// A «qr» block in an answer is drawn as a code, with what it holds written under it.
import { expect, test } from './app'

test('a Wi-Fi block becomes a code with the network name, and a broken one stays code', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(
    'Eccolo:\n\n```qr\n{"wifi": {"nome": "Casa", "password": "segreta"}}\n```\n\n```qr\nnon è un codice\n```'
  )
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Un QR per il Wi-Fi')
  await window.getByRole('button', { name: 'Invia' }).click()
  const code = window.getByRole('img', { name: 'Codice QR: Wi-Fi «Casa»' })
  await expect(code).toBeVisible()
  await expect(window.getByText('Wi-Fi «Casa»')).toBeVisible()
  await expect(window.getByText('non è un codice')).toBeVisible()
})
