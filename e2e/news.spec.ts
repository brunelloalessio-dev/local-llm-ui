// What is new after an update: it opens once, and again from the Settings.
import { devices, webkit } from '@playwright/test'
import { expect, test } from './app'

test.use({ extra: { news: true } })

test('shows the news once and again from the settings', async ({ fioca }) => {
  const { window } = fioca
  const news = window.getByRole('dialog', { name: 'Cosa c’è di nuovo' })
  await news.getByRole('button', { name: 'Va bene' }).click()
  await expect(news).toBeHidden()

  await window.reload()
  await expect(window.getByRole('button', { name: 'Impostazioni' })).toBeVisible()
  await expect(news).toBeHidden()

  await window.getByRole('button', { name: 'Impostazioni' }).click()
  await window.getByRole('button', { name: 'Novità' }).click()
  await expect(news).toBeVisible()
})

test('shows the news on the phone', async ({ fioca }) => {
  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await phone.goto(fioca.address)
    const news = phone.getByRole('dialog', { name: 'Cosa c’è di nuovo' })
    await news.getByRole('button', { name: 'Va bene' }).click()
    await expect(news).toBeHidden()
  } finally {
    await browser.close()
  }
})
