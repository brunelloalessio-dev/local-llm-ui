// The kind line above the message box when the computer has too little free memory to load the
// model of the chat. Memory and the unloaded model are made up, so it shows on any computer.
import { expect, test } from './app'
import { FAKE_MODEL } from './fakeOllama'

test.use({ extra: { freeMemory: 2_000_000_000 } })

test('with little free memory and the model not loaded, the line says the answer may be slow', async ({ fioca }) => {
  await expect(fioca.window.getByText(`Il computer ha poca memoria libera per caricare «${FAKE_MODEL}»`)).toBeVisible()
})

test('writing a message starts loading the model, and a faint candle says so until it is in', async ({ fioca }) => {
  const { window } = fioca
  const line = window.getByText(`Carico «${FAKE_MODEL}»…`)
  await window.locator('#messaggio').fill('Che ore sono a Lisbona?')
  await expect(line).toBeVisible()
  if (process.env.E2E_FOTO) await window.screenshot({ path: 'foto-e2e/carico-mentre-scrivi.png' })
  await expect(line).toBeHidden()
  await expect(window.getByText(/poca memoria libera/)).toBeHidden({ timeout: 10_000 })
})
