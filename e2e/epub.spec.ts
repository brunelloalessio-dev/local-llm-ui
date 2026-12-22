// A book in the ePub format: read by chapters, and its citation opens the chapter, from the phone too.
import { devices, webkit } from '@playwright/test'
import { makeEpub } from '../test/epubFile'
import { expect, skipNews, test } from './app'

const BOOK = { name: 'faro.epub', mimeType: 'application/epub+zip', buffer: Buffer.from(makeEpub()) }

test('a book is read by chapters, and a citation opens the right one', async ({ fioca }) => {
  const { window, ollama, address } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  const attach = async (file: typeof BOOK) => {
    await window.getByRole('button', { name: 'Allega' }).click()
    const chooser = window.waitForEvent('filechooser')
    await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
    await (await chooser).setFiles(file)
  }
  const locked = Buffer.from(makeEpub({ protectedBy: 'http://ns.adobe.com/adept/xmlenc#aes128-cbc' }))
  await attach({ ...BOOK, name: 'chiuso.epub', buffer: locked })
  await expect(window.getByText('Questo libro ha una protezione')).toBeVisible()
  await attach(BOOK)
  await expect(window.getByText('faro.epub')).toBeVisible()
  ollama.replies.push('Il gatto si chiama Nostromo [capitolo 3].')
  await window.locator('#messaggio').fill('Come si chiama il gatto?')
  await window.getByRole('button', { name: 'Invia' }).click()
  await window.getByRole('button', { name: 'Apri il libro al capitolo 3' }).click()
  const viewer = window.getByRole('dialog', { name: 'faro.epub' })
  await expect(viewer.getByText('Il gatto si chiamava Nostromo.')).toBeInViewport()
  await expect(viewer.getByRole('heading', { name: 'cap. 3' })).toBeVisible()
  expect(ollama.contexts.at(-1)).toContain('[capitolo 2]')
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/epub.png` })
  // Closing it leaves the chat as it was.
  await window.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
  await expect(window.locator('#messaggio')).toBeVisible()

  const browser = await webkit.launch()
  try {
    const phone = await browser.newPage({ ...devices['iPhone 15'], serviceWorkers: 'block' })
    await skipNews(phone)
    await phone.goto(address)
    await phone.getByRole('button', { name: 'Apri il libro al capitolo 3' }).tap()
    await expect(phone.getByRole('dialog', { name: 'faro.epub' }).getByText('Nostromo')).toBeVisible()
  } finally {
    await browser.close()
  }
})
