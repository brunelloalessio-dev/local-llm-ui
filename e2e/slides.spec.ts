// A presentation: the slides in small, one corrected and one removed, and the .pptx saved.
import { expect, test } from './app'

test('slides are corrected on the card and saved as a .pptx', async ({ fioca }) => {
  const { window, ollama } = fioca
  const deck = {
    titolo: 'Le api',
    diapositive: [
      { titolo: 'Le api in città', punti: ['Perché contano'] },
      { titolo: 'Cosa fanno', punti: ['Impollinano', 'Fanno il miele'] },
      { titolo: 'Grazie', punti: [] }
    ]
  }
  ollama.replies.push(`Eccole.\n\n\`\`\`diapositive\n${JSON.stringify(deck)}\n\`\`\``)
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Fammi 3 diapositive sulle api')
  await window.getByRole('button', { name: 'Invia' }).click()
  const card = window.getByRole('region', { name: 'Le api' })
  await expect(card.getByText('3 diapositive')).toBeVisible()
  await card.getByRole('button', { name: /^Diapositiva 2: *Cosa fanno/ }).click()
  await card.getByLabel('Titolo').fill('Il loro lavoro')
  await card.getByLabel(/^Punti/).fill('Impollinano i giardini\nFanno il miele')
  await expect(card.getByRole('button', { name: /^Diapositiva 2: *Il loro lavoro/ })).toBeVisible()
  if (process.env.SHOT) {
    await window.mouse.move(0, 0)
    await card.screenshot({ path: `${process.env.SHOT}/slides.png` })
  }
  await card.getByRole('button', { name: /^Diapositiva 3: *Grazie/ }).click()
  await card.getByRole('button', { name: 'Togli questa' }).click()
  await expect(card.getByText('2 diapositive')).toBeVisible()
  // Electron does not raise Playwright's download event, so the file is caught where the page makes it.
  await window.evaluate(() => {
    const make = URL.createObjectURL.bind(URL)
    URL.createObjectURL = (blob) => {
      void (blob as Blob).text().then((text) => ((window as unknown as { saved: string }).saved = text))
      return make(blob)
    }
  })
  await card.getByRole('button', { name: 'Salva .pptx' }).click()
  // The zip is stored as it is, so the words can be read in it.
  const saved = () => window.evaluate(() => (window as unknown as { saved?: string }).saved ?? '')
  await expect.poll(saved).toContain('Il loro lavoro')
  expect(await saved()).toContain('Impollinano i giardini')
  expect(await saved()).not.toContain('Grazie')
})
