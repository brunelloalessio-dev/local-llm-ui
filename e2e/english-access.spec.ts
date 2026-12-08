// The page for the phone, in English, when it cannot reach the computer.
import { devices, webkit } from '@playwright/test'
import { expect, test, skipNews } from './app'

test.use({ extra: { language: 'en' } })

/** An iPhone set to English. */
const IPHONE = { ...devices['iPhone 15'], locale: 'en-GB', serviceWorkers: 'block' as const }

test('with no computer answering, the access screen is in English', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage(IPHONE)
    await phone.route('**/api/**', (route) => route.abort())
    // Finding nothing, the page tries every address of the network it is on: on some machines
    // that takes longer than the test waits. Here it is told of no network.
    await phone.addInitScript(() => {
      ;(globalThis as any).RTCPeerConnection = class {
        createDataChannel() {}
        createOffer = () => new Promise(() => {})
        close() {}
      }
    })
    await skipNews(phone)
    await phone.goto(fioca.address)
    await expect(phone.getByRole('heading', { name: 'Fioca cannot be reached' })).toBeVisible()
    await expect(phone.getByRole('button', { name: 'Try again' })).toBeVisible()
  } finally {
    await browser.close()
  }
})
