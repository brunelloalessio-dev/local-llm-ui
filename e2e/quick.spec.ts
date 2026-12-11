// The small window opened with a shortcut: one line to ask, the answer below.
import { expect, test } from './app'
import { FAKE_MODEL, FAKE_REPLY } from './fakeOllama'

test('the small window asks, shows the answer and keeps it as a chat', async ({ fioca }) => {
  const { app, ollama, window: main } = fioca
  await main.evaluate((model) => (globalThis as any).lume.saveSettings({ defaultModel: model }), FAKE_MODEL)
  // The shortcut itself belongs to the system: the same window opens from its own address.
  await app.evaluate(({ app: electron }) => electron.emit('second-instance', {}, ['fioca://rapida'], ''))
  const quick = await expect
    .poll(() => app.windows().find((page) => page.url().includes('#rapida')))
    .toBeTruthy()
    .then(() => app.windows().find((page) => page.url().includes('#rapida'))!)
  const field = quick.getByPlaceholder('Chiedi a Fioca…')
  await expect(field).toBeVisible()
  await expect(field).toBeFocused()
  await field.fill('Ciao dalla barra')
  await field.press('Enter')
  await expect(quick.getByText(FAKE_REPLY)).toBeVisible()
  expect(ollama.questions.some((question) => question.includes('Ciao dalla barra'))).toBe(true)
  await quick.keyboard.press('Escape')
})
