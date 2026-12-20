// The «Scarica» menu of the expenses table: it opens inside the window and saves a CSV.
import { expect, test } from './app'

const BLOCK =
  '```spese\n' +
  JSON.stringify({
    titolo: 'Dicembre',
    righe: [
      { data: '2026-12-01', voce: 'Gasolio', importo: 60.5, categoria: 'Auto' },
      { data: '2026-12-03', voce: 'Spesa', importo: 42.1, categoria: 'Casa' }
    ]
  }) +
  '\n```'

for (const width of [390, 1100]) {
  test(`the download menu stays inside the window at ${width}px and saves the CSV`, async ({ fioca }, info) => {
    const { window, ollama } = fioca
    await window.setViewportSize({ width, height: 800 })
    ollama.replies.push(BLOCK)
    const box = window.getByRole('textbox', { name: 'Messaggio' })
    await box.fill('Fammi la tabella delle spese')
    await box.press('Enter')
    const button = window.getByRole('button', { name: 'Scarica' })
    await expect(button).toBeVisible()
    await button.click()
    const menu = window.getByRole('menu')
    await expect(menu).toBeVisible()
    const rect = await menu.boundingBox()
    expect(rect && rect.x >= 0 && rect.x + rect.width <= width).toBe(true)
    await window.screenshot({ path: info.outputPath(`menu-${width}.png`) })
    // Electron does not raise Playwright's download event, so the file is caught where the page makes it.
    await window.evaluate(() => {
      const make = URL.createObjectURL.bind(URL)
      URL.createObjectURL = (blob) => {
        void (blob as Blob).text().then((text) => ((window as unknown as { saved: string }).saved = text))
        return make(blob)
      }
    })
    await window.getByRole('menuitem', { name: /CSV/ }).click()
    await expect
      .poll(() => window.evaluate(() => (window as unknown as { saved?: string }).saved ?? ''))
      .toContain('Gasolio;Auto;60,50')
  })
}
