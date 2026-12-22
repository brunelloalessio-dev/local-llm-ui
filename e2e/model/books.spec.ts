// A book with the real model: the answer comes from the right chapter and cites it.
import { makeEpub } from '../../test/epubFile'
import { expect, test } from '../app'
import { ask, attach, newChat, realSettings } from './real'

test.use({ extra: { settings: realSettings() } })

test('a question on a book is answered from its chapter, which is cited', async ({ fioca }) => {
  const { window } = fioca
  await newChat(window)
  const buffer = Buffer.from(makeEpub())
  await attach(window, 'Documento', [{ name: 'faro.epub', mimeType: 'application/epub+zip', buffer }])
  await expect(window.getByText('faro.epub')).toBeVisible()
  const { content } = await ask(window, 'Come si chiama il gatto, e in che capitolo se ne parla?')
  expect(content).toMatch(/Nostromo/)
  await window.getByRole('button', { name: 'Apri il libro al capitolo 3' }).first().click()
  await expect(window.getByRole('dialog', { name: 'faro.epub' }).getByText('Nostromo')).toBeVisible()
})
