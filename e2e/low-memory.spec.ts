// The kind line above the message box when the computer has too little free memory to load the
// model of the chat. Memory and the unloaded model are made up, so it shows on any computer.
import { expect, test } from './app'
import { FAKE_MODEL } from './fakeOllama'

test.use({ extra: { freeMemory: 2_000_000_000 } })

test('with little free memory and the model not loaded, the line says the answer may be slow', async ({ fioca }) => {
  await expect(fioca.window.getByText(`Il computer ha poca memoria libera per caricare «${FAKE_MODEL}»`)).toBeVisible()
})
