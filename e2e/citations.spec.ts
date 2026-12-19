// «[pagina N]» in an answer opens the PDF the answer is about, at that page.
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'

/** A one page PDF with a line of text. */
const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Resources<</Font<</F 4 0 R>>>>/Contents 5 0 R>>endobj
4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
5 0 obj<</Length 44>>stream
BT /F 24 Tf 30 100 Td (Preventivo) Tj ET
endstream endobj
trailer<</Root 1 0 R>>`

test('a page cited by the answer opens the attached PDF, and without a PDF it stays text', async ({ fioca }) => {
  const { window, ollama } = fioca
  // Without any file the citation is only text.
  ollama.replies.push('Costa 40 euro [pagina 1].')
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.locator('#messaggio').fill('Quanto costa?')
  await window.getByRole('button', { name: 'Invia' }).click()
  await expect(window.getByText('Costa 40 euro [pagina 1].')).toBeVisible()
  await expect(window.getByRole('button', { name: 'Apri il documento a pagina 1' })).toHaveCount(0)

  // With the PDF still on the computer it is a button.
  const document = join(mkdtempSync(join(tmpdir(), 'lume-e2e-cite-')), 'preventivo.pdf')
  writeFileSync(document, PDF)
  await window.getByRole('button', { name: 'Allega' }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles(document)
  await expect(window.getByText('preventivo.pdf')).toBeVisible()
  ollama.replies.push('Il titolo è Preventivo [pagina 1].')
  await window.locator('#messaggio').fill('Cosa dice?')
  await window.getByRole('button', { name: 'Invia' }).click()
  await window.getByRole('button', { name: 'Apri il documento a pagina 1' }).click()
  await expect(window.getByRole('dialog').locator('canvas')).toBeVisible()
})

test.describe('a project document', () => {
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

  test('a page the search found opens the text of that document at that page', async ({ fioca }) => {
    const { window, ollama } = fioca
    ollama.replies.push({ tool: 'cerca_documenti', args: { query: 'franchigia furto' } })
    ollama.replies.push('La franchigia è di 250 euro [pagina 2].')
    await expect(window.locator('#messaggio')).toBeEnabled()
    await window.locator('#messaggio').fill('Quanto è la franchigia per il furto?')
    await window.getByRole('button', { name: 'Invia' }).click()
    await window.getByRole('button', { name: 'Apri il documento a pagina 2' }).click()
    const viewer = window.getByRole('dialog')
    await expect(viewer.getByRole('heading', { name: 'Polizza.pdf' })).toBeVisible()
    await expect(viewer.getByText('La franchigia per il furto è di 250 euro.')).toBeVisible()
    // The pieces travelled to the model with their page: it is what the answer cites.
    expect(ollama.contexts.at(-1)).toContain('pagina 2')
  })
})
