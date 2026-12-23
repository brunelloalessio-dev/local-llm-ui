// ⌘K looks inside the documents of the projects: one click opens the page with the words coloured.
import { expect, test } from './app'

test.use({
  extra: {
    projectDocuments: [
      {
        name: 'Polizza.pdf',
        text: '[pagina 1]\nCondizioni generali.\n\n[pagina 2]\nLa franchigia per il furto è di 250 euro.'
      }
    ]
  }
})

test('words inside a document are found, and the page opens with them coloured', async ({ fioca }) => {
  const { window } = fioca
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.keyboard.press('ControlOrMeta+k')
  const field = window.getByRole('combobox', { name: 'Cerca in tutta Fioca' })
  await field.fill('franchigia per il furto')
  const line = window.getByRole('option', { name: /Polizza\.pdf, p\. 2/ })
  await expect(line).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/palette-documents.png` })
  await line.click()
  const viewer = window.getByRole('dialog', { name: 'Polizza.pdf' })
  await expect(viewer.getByRole('textbox', { name: 'Cerca nel documento' })).toHaveValue('franchigia per il furto')
  await expect
    .poll(() =>
      window.evaluate(() =>
        [...(CSS.highlights.get('document-found-now') ?? [])].map((range) => (range as Range).toString())
      )
    )
    .toEqual(['franchigia per il furto'])
})
