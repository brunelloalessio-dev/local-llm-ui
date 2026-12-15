// The page /rapido for the Home screen of the phone: one field and three buttons.
import { devices, webkit } from '@playwright/test'
import { expect, test, skipNews } from './app'
import { FAKE_MODEL, FAKE_REPLY } from './fakeOllama'

test('the quick page sends the text with the button instruction and shows the reply', async ({ fioca }) => {
  await fioca.window.evaluate((model) => (globalThis as any).lume.saveSettings({ defaultModel: model }), FAKE_MODEL)
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(`${fioca.address}/rapido`)
    const field = phone.getByPlaceholder('Scrivi o incolla qui…')
    await expect(field).toBeVisible()
    // Nothing to send yet: the three buttons wait.
    await expect(phone.getByRole('button', { name: 'Chiedi' })).toBeDisabled()

    await field.fill('Una lente raccoglie la luce e la porta in un punto.')
    await phone.getByRole('button', { name: 'Riassumi' }).tap()

    await expect(phone.getByText(FAKE_REPLY)).toBeVisible()
    expect(fioca.ollama.questions[0]).toContain('Riassumi in poche righe')
    expect(fioca.ollama.questions[0]).toContain('Una lente raccoglie la luce')
  } finally {
    await browser.close()
  }
})
