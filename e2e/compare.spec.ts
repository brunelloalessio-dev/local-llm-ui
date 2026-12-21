// «Confronta» on two attached PDFs: the panel says how many places changed and shows them.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PDFDocument } from '@cantoo/pdf-lib'
import { expect, test } from './app'

/** Writes a one page PDF with these lines. */
async function makePdf(path: string, lines: string[]): Promise<string> {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595, 842])
  lines.forEach((line, index) => page.drawText(line, { x: 50, y: 760 - index * 30, size: 14 }))
  writeFileSync(path, await pdf.save())
  return path
}

test('two PDFs are compared before they are sent', async ({ fioca }) => {
  const { window, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-compare-'))
  const lines = ['Contratto di affitto', 'Canone mensile 700 euro', 'Durata quattro anni']
  const files = [
    await makePdf(join(folder, 'prima.pdf'), lines),
    await makePdf(join(folder, 'dopo.pdf'), [lines[0], 'Canone mensile 750 euro', lines[2]])
  ]
  await expect(window.locator('#messaggio')).toBeEnabled()
  await window.getByRole('button', { name: 'Allega', exact: true }).click()
  const chooser = window.waitForEvent('filechooser')
  await window.getByRole('menuitem', { name: 'Documento', exact: true }).click()
  await (await chooser).setFiles(files)
  await expect(window.getByText('dopo.pdf')).toBeVisible()
  await window.getByRole('button', { name: 'Confronta', exact: true }).click()
  const panel = window.getByRole('complementary', { name: 'Confronto' })
  await expect(panel.getByText('1 cambio')).toBeVisible()
  await expect(panel.getByText('700').first()).toBeVisible()
  await expect(panel.getByText('750').first()).toBeVisible()
  // Nothing was asked to the model.
  expect(ollama.questions).toHaveLength(0)
  rmSync(folder, { recursive: true, force: true })
})
