// The example chat, while there is no model: opened from the checklist and from a new chat, and never saved.
import { devices, webkit } from '@playwright/test'
import { expect, skipNews, test } from './app'

test.use({ extra: { firstStart: true } })

test('the checklist offers an example chat, whose answers work, and closing goes back to it', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await window.getByRole('button', { name: 'Avanti' }).click()
  await window.getByRole('button', { name: 'Avanti' }).click()
  await window.getByRole('button', { name: 'Inizia' }).click()
  const checklist = window.getByRole('dialog', { name: 'Prepariamo Fioca' })
  await expect(checklist).toContainText('Manca il modello')
  await checklist.getByRole('button', { name: 'Guarda un esempio' }).click()

  const example = window.getByRole('dialog', { name: 'Esempio · non si salva' })
  await expect(example.getByText('Quanto ho speso di bollette')).toBeVisible()
  await expect(example.getByText('Bollette, in euro')).toBeVisible()
  const shot = process.env.SHOT_DIR
  if (shot) await window.screenshot({ path: `${shot}/ex-1.png` })
  const next = example.getByRole('button', { name: 'Avanti' })
  await next.click()
  // The table opens as a real sheet, over the example.
  await example.getByRole('button', { name: 'Foglio', exact: true }).click()
  const sheet = window.getByRole('dialog', { name: 'Foglio' })
  await expect(sheet.getByText('58,40 €')).toBeVisible()
  await sheet.getByRole('button', { name: 'Chiudi', exact: true }).click()
  await expect(sheet).toHaveCount(0)
  await next.click()
  await expect(example.locator('.katex').first()).toBeVisible()
  await next.click()
  await expect(example.getByText('È un codice vero')).toBeVisible()
  await expect(next).toHaveCount(0)
  await example.getByRole('button', { name: 'Chiudi', exact: true }).last().click()
  await expect(example).toHaveCount(0)
  await expect(checklist).toBeVisible()

  // Nothing was asked and nothing was saved.
  expect(ollama.contexts).toHaveLength(0)
  const chats = await window.evaluate(async () => {
    const page = globalThis as unknown as { lume: { getState: () => Promise<{ conversations: unknown[] }> } }
    return (await page.lume.getState()).conversations.length
  })
  expect(chats).toBe(0)

  // A phone finds it in the new chat, as long as nobody can answer.
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    if (shot) await phone.screenshot({ path: `${shot}/ex-phone-new.png`, scale: 'css' })
    await phone.getByRole('button', { name: 'Guarda un esempio' }).tap()
    await phone.getByRole('button', { name: 'Avanti' }).tap()
    await expect(phone.getByText('58,40 €')).toBeVisible()
    if (shot) await phone.screenshot({ path: `${shot}/ex-phone.png`, scale: 'css' })
    expect(await phone.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(393)
    await phone.getByRole('button', { name: 'Chiudi', exact: true }).tap()
    await expect(phone.getByRole('dialog')).toHaveCount(0)
  } finally {
    await browser.close()
  }
})
