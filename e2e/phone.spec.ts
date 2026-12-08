// The page for the phone, served by the app to a browser with the size and engine of an iPhone.
// ! WebKit here is not Safari on a real iPhone: the checks on a real phone are still needed.
import { devices, webkit } from '@playwright/test'
import { expect, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

test('from the phone a message is sent and both screens show the reply', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await phone.goto(fioca.address)
    await expect(phone.getByText('Una lente raccoglie la luce')).toBeVisible()

    const box = phone.locator('#messaggio')
    await expect(box).toBeEnabled()
    await box.fill('E di notte?')
    await phone.getByRole('button', { name: 'Invia' }).tap()

    await expect(phone.getByText(FAKE_REPLY)).toBeVisible()
    await expect(fioca.window.getByText(FAKE_REPLY)).toBeVisible()
    expect(fioca.ollama.questions[0]).toContain('E di notte?')
  } finally {
    await browser.close()
  }
})
