// Two copies at once, as on two computers of the house: each keeps its own chats, and the page of one leads to the other.
import { webkit } from '@playwright/test'
import { expect, openCopy, SEEDED_TITLE, skipNews, test } from './app'
import { FAKE_REPLY } from './fakeOllama'

test('each copy answers with its own chats, and the phone finds the way to the other one', async ({ fioca }) => {
  const other = await openCopy({
    chats: [{ id: 'orto', title: 'L’orto di casa', question: 'Quando semino i pomodori?', daysAgo: 0 }],
    settings: { peers: [{ name: 'Studio', address: 'lume-studio.local:8790' }] }
  })
  const browser = await webkit.launch()
  try {
    await other.window.locator('#messaggio').fill('Solo nella seconda copia')
    await other.window.getByRole('button', { name: 'Invia' }).click()
    await expect(other.window.getByText(FAKE_REPLY)).toBeVisible()
    expect(fioca.ollama.questions).toHaveLength(0)

    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
    await skipNews(page)
    await page.goto(fioca.address)
    await expect(page.getByText(SEEDED_TITLE).first()).toBeAttached()
    await expect(page.getByText('L’orto di casa')).toHaveCount(0)
    await page.goto(other.address)
    await expect(page.getByText('L’orto di casa').first()).toBeAttached()
    // The way to the other computer, at the address written in the Settings.
    await page.getByRole('button', { name: 'Conversazioni', exact: true }).tap()
    // On a phone the foot of the menu opens from the line that says how the model is.
    await page.getByRole('button', { name: 'Ollama attivo' }).tap()
    const link = page.getByRole('link', { name: 'Apri Studio' })
    await expect(link).toHaveAttribute('href', 'http://lume-studio.local:8790/')
  } finally {
    await browser.close()
    await other.close()
  }
})
