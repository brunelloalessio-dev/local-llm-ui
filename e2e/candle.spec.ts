// The candle of the new chat: as tall as the day that is left, blown out by a click, lit again by itself.
// Then the sheets with nothing in them, which say the first thing to do.
import { webkit, type Locator, type Page } from '@playwright/test'
import { APPEARANCE_KEY } from '../src/shared/appearance'
import { expect, openEntry, skipNews, test } from './app'

/** The candle, in a page where a new chat is open. */
const candleOf = (page: Page): Locator => page.getByRole('button', { name: 'Soffia sulla candela' })

/** How tall the wax is on screen, in pixels. */
const waxOf = async (page: Page): Promise<number> => (await candleOf(page).locator('rect').boundingBox())?.height ?? 0

/** Opens a new chat in the window. */
const newChat = async (window: Page): Promise<void> => {
  await window
    .getByRole('button', { name: /^Nuova chat/ })
    .filter({ visible: true })
    .first()
    .click()
  await expect(candleOf(window)).toBeVisible()
}

test('a click blows the candle out, a second one changes nothing, and it lights again by itself', async ({ fioca }) => {
  const { window, ollama } = fioca
  await newChat(window)
  const candle = candleOf(window)
  const flame = window.locator('[data-fiamma]')
  // ! On a small screen it starts a few points above the edge, and the click scrolls it into sight: it is measured after.
  await candle.scrollIntoViewIfNeeded()
  const before = await candle.boundingBox()
  await candle.click()
  await expect(flame).toHaveAttribute('data-spenta', 'true')
  await window.waitForTimeout(900)
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/candle-blown.png` })
  await candle.click()
  expect(await candle.boundingBox()).toEqual(before)
  // Counted from the first click: the second did not start it again.
  await expect(flame).not.toHaveAttribute('data-spenta', 'true', { timeout: 2900 })

  await candle.press('Enter')
  await expect(flame).toHaveAttribute('data-spenta', 'true')
  await expect(flame).not.toHaveAttribute('data-spenta', 'true', { timeout: 5000 })
  expect(ollama.questions).toHaveLength(0)
})

test('with reduced motion the candles stay as they are', async ({ fioca }) => {
  const { window } = fioca
  await window.emulateMedia({ reducedMotion: 'reduce' })
  await newChat(window)
  await candleOf(window).click()
  await window.waitForTimeout(300)
  await expect(window.locator('[data-spenta]')).toHaveCount(0)
  // The small candle of an empty sheet, the same as the diary's, is still too.
  await window.getByRole('button', { name: 'Liste' }).click()
  await expect(window.locator('.wax-candle-flame')).toHaveCSS('animation-name', 'none')
  await expect(window.locator('.wax-candle-wax').first()).toHaveCSS('transition-duration', '0s')
})

test('the candle burns down with the day, and its flame goes down with the wax', async ({ fioca }) => {
  test.setTimeout(90_000)
  const browser = await webkit.launch()
  try {
    for (const [width, height] of [
      [1200, 800],
      [390, 844]
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' })
      await skipNews(page)
      const seen: { wax: number; flame: number; button: number }[] = []
      for (const hour of [8, 14, 22]) {
        await page.clock.setFixedTime(new Date(2026, 11, 24, hour))
        await page.goto(fioca.address)
        await expect(page.locator('#messaggio')).toBeVisible()
        if (!(await candleOf(page).isVisible())) await newChat(page)
        await expect(candleOf(page)).toBeVisible()
        const box = async (one: Locator) => (await one.boundingBox()) ?? { y: 0, height: 0 }
        seen.push({
          wax: await waxOf(page),
          flame: (await box(page.locator('[data-fiamma]'))).y,
          button: (await box(candleOf(page))).height
        })
        for (const theme of process.env.SHOT ? ['dark', 'light'] : []) {
          await page.evaluate(
            ([key, value]) => localStorage.setItem(key, JSON.stringify({ theme: value })),
            [APPEARANCE_KEY, theme]
          )
          await page.reload()
          await expect(candleOf(page)).toBeVisible()
          await page.waitForTimeout(2500)
          await page.screenshot({ path: `${process.env.SHOT}/day-${width}-${hour}-${theme}.png` })
        }
      }
      const [morning, afternoon, night] = seen
      expect(morning.wax).toBeGreaterThan(afternoon.wax)
      expect(afternoon.wax).toBeGreaterThan(night.wax)
      expect(night.wax).toBeGreaterThan(0)
      // The flame sits on the wax, and the space of the candle is always the same.
      expect(night.flame - morning.flame).toBeCloseTo(morning.wax - night.wax, 0)
      expect(night.button).toBe(morning.button)
      await page.close()
    }
  } finally {
    await browser.close()
  }
})

test('the sheets with nothing in them say how to begin', async ({ fioca }) => {
  const { window } = fioca
  const sheet = window.getByRole('dialog')
  const shot = async (name: string) => {
    if (!process.env.SHOT) return
    // The sheet fades in.
    await window.waitForTimeout(400)
    await window.screenshot({ path: `${process.env.SHOT}/empty-${name}.png` })
    await window.evaluate(() => document.documentElement.classList.add('light'))
    await window.setViewportSize({ width: 390, height: 640 })
    await window.screenshot({ path: `${process.env.SHOT}/empty-${name}-light-390.png` })
    await window.setViewportSize({ width: 1180, height: 820 })
    await window.evaluate(() => document.documentElement.classList.remove('light'))
  }
  await window.getByRole('button', { name: 'Liste' }).click()
  await expect(sheet.getByText('Nessuna lista, per ora')).toBeVisible()
  await shot('lists')
  await sheet.getByRole('button', { name: 'Comincia una lista' }).click()
  await expect(sheet.getByRole('textbox', { name: 'Cosa aggiungere' })).toBeFocused()
  await window.keyboard.type('latte')
  await window.keyboard.press('Enter')
  await expect(sheet.getByRole('checkbox', { name: 'latte' })).toBeVisible()
  await expect(sheet.getByText('Nessuna lista, per ora')).toBeHidden()
  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()

  await openEntry(window, 'Raccolta')
  await expect(sheet.getByText('Ancora niente')).toBeVisible()
  await expect(sheet.getByText(/^Il tasto «Tieni»/)).toBeVisible()
  await shot('kept')
  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()

  await openEntry(window, 'Spese e acquisti')
  await expect(sheet.getByText(/^Fotografa uno scontrino/)).toBeVisible()
  await shot('ledger')
  await sheet.getByRole('tab', { name: 'Le mie cose' }).click()
  await expect(sheet.getByText(/^Scrivi «ho comprato…»/)).toBeVisible()
  await window.keyboard.press('Escape')
  await expect(sheet).toBeHidden()

  await openEntry(window, 'Le mie istruzioni')
  await expect(sheet.getByText('Nessuna istruzione, per ora')).toBeVisible()
  await shot('prompts')
  await sheet.getByRole('button', { name: 'Nuovo testo pronto' }).click()
  await expect(sheet.getByRole('textbox', { name: 'Nome' })).toBeVisible()
})
