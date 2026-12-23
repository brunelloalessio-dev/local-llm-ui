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

test('a table in the small window keeps its buttons and their tooltips', async ({ fioca }) => {
  const { app, ollama, window: main } = fioca
  await main.evaluate((model) => (globalThis as any).lume.saveSettings({ defaultModel: model }), FAKE_MODEL)
  ollama.replies.push('| Voce | Euro |\n| --- | --- |\n| Pane | 3 |')
  await app.evaluate(({ app: electron }) => electron.emit('second-instance', {}, ['fioca://rapida'], ''))
  await expect.poll(() => app.windows().find((page) => page.url().includes('#rapida'))).toBeTruthy()
  const quick = app.windows().find((page) => page.url().includes('#rapida'))!
  await quick.getByPlaceholder('Chiedi a Fioca…').fill('Una tabella')
  await quick.keyboard.press('Enter')
  await quick.getByRole('button', { name: 'CSV' }).hover()
  await expect(quick.getByRole('tooltip')).toContainText('trascinare')
})

test('the small window offers to summarise the copied text', async ({ fioca }) => {
  const { app, ollama, window: main } = fioca
  await main.evaluate((model) => (globalThis as any).lume.saveSettings({ defaultModel: model }), FAKE_MODEL)
  // The clipboard is the one of whoever runs the test: it is put back at the end.
  const before = await app.evaluate(({ clipboard }) => clipboard.readText())
  await app.evaluate(({ clipboard }) => clipboard.writeText('Gentile cliente, la sua fattura è pronta.'))
  try {
    await app.evaluate(({ app: electron }) => electron.emit('second-instance', {}, ['fioca://rapida'], ''))
    await expect.poll(() => app.windows().find((page) => page.url().includes('#rapida'))).toBeTruthy()
    const quick = app.windows().find((page) => page.url().includes('#rapida'))!
    await expect(quick.getByText('Copiato: «Gentile cliente, la sua fattura è pronta.»')).toBeVisible()
    await quick.getByRole('button', { name: 'Riassumi' }).click()
    await expect(quick.getByText(FAKE_REPLY)).toBeVisible()
    expect(ollama.questions.some((question) => question.startsWith('Riassumi in poche righe'))).toBe(true)
  } finally {
    await app.evaluate(({ clipboard }, text) => clipboard.writeText(text), before)
  }
})

test('the address of the small window opens that one alone, and leaves the big one where it is', async ({ fioca }) => {
  const { app } = fioca
  /** Which windows are on the screen. */
  const shown = () =>
    app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .filter((window) => window.isVisible())
        .map((window) => (window.webContents.getURL().includes('#rapida') ? 'small' : 'big'))
    )
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].hide())
  // ! On Windows the address comes through a second launch, which used to bring the big window in front: it took the
  // ! focus, and the small one put itself away.
  await app.evaluate(({ app: electron }) => electron.emit('second-instance', {}, ['fioca.exe', 'fioca://rapida'], ''))
  await expect.poll(shown).toEqual(['small'])
  // A plain second launch still brings the big one back.
  await app.evaluate(({ app: electron }) => electron.emit('second-instance', {}, ['fioca.exe'], ''))
  await expect.poll(shown).toContain('big')
})
