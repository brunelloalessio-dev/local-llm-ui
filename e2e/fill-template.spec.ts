// «Riempi un modello Word»: the two files, the pairs, a hole in amber, a file for each row and one with all of them.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ElectronApplication } from '@playwright/test'
import { docxFromMarkdown } from '../src/shared/office/docxWrite'
import { openZip } from '../src/shared/office/zip'
import { expect, test } from './app'

/** Makes the dialogs of the system answer at once with a path. */
const answer = (app: ElectronApplication, path: string) =>
  app.evaluate(({ dialog }, filePath) => {
    dialog.showOpenDialog = (async () => ({
      canceled: false,
      filePaths: [filePath]
    })) as unknown as typeof dialog.showOpenDialog
    dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as unknown as typeof dialog.showSaveDialog
  }, path)

const words = async (path: string) =>
  (await openZip(new Uint8Array(readFileSync(path)))('word/document.xml')).replace(/<[^>]+>/g, '')

test('a letter for each row, with the hole left in sight, and all of them in one file', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-fill-'))
  try {
    const template = join(folder, 'Lettera ai soci.docx')
    const sheet = join(folder, 'soci.csv')
    writeFileSync(
      template,
      docxFromMarkdown('# Quota 2027\n\nGentile [Nome],\n\nla quota è di {{Quota}} euro, entro il [Scadenza].')
    )
    writeFileSync(sheet, 'Nome e cognome;Quota 2027\nAnna Verdi;45,00\nLuca Neri;\nIrene Fonti;30,00\n')
    const before = readFileSync(template)

    await expect(window.locator('#messaggio')).toBeEnabled()
    await window.getByRole('button', { name: 'Allega' }).click()
    await window.getByRole('menuitem', { name: 'Riempi un modello Word…' }).click()
    const dialog = window.getByRole('dialog', { name: 'Riempi un modello Word' })
    await answer(app, template)
    await dialog.getByRole('button', { name: 'Scegli il Word' }).click()
    await expect(dialog.getByText('Lettera ai soci.docx')).toBeVisible()
    await answer(app, sheet)
    await dialog.getByRole('button', { name: 'Scegli l’Excel o il CSV' }).click()

    await expect(dialog.getByRole('button', { name: 'Da dove viene Nome: Nome e cognome' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Da dove viene Quota: Quota 2027' })).toBeVisible()
    await expect(dialog.getByText('1 incompleta: riga 3')).toBeVisible()
    await dialog.getByRole('button', { name: 'Da dove viene Scadenza: Scegli una colonna' }).click()
    await window.getByRole('menuitemradio', { name: 'Un testo uguale per tutte' }).click()
    await dialog.getByRole('textbox', { name: 'Testo per Scadenza' }).fill('31 gennaio')
    await dialog.getByRole('button', { name: 'Vedi la prima' }).click()
    await expect(dialog.getByText('la quota è di 45,00 euro, entro il 31 gennaio.')).toBeVisible()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/fill.png` })

    const letters = mkdtempSync(join(folder, 'lettere-'))
    await answer(app, letters)
    await dialog.getByRole('button', { name: 'Crea 3 lettere' }).click()
    await expect(dialog.getByText(/^Create 3 lettere/)).toBeVisible()
    // Made twice, nothing is written over.
    await dialog.getByRole('button', { name: 'Crea 3 lettere' }).click()
    await expect.poll(() => readdirSync(letters).length).toBe(6)
    expect(readdirSync(letters).sort()).toContain('Lettera ai soci - Anna Verdi (2).docx')
    expect(await words(join(letters, 'Lettera ai soci - Luca Neri.docx'))).toContain('la quota è di {{Quota}} euro')

    // Without the incomplete row, in one file. ! The template itself was picked as the place to save: it stays.
    await dialog.getByRole('checkbox', { name: 'Salta le righe incomplete' }).check()
    await dialog.getByRole('checkbox', { name: 'Un Word solo, una lettera per pagina' }).check()
    await answer(app, template)
    await dialog.getByRole('button', { name: 'Crea 2 lettere' }).click()
    await expect(dialog.getByText('Create 2 lettere in «Lettera ai soci (2).docx».')).toBeVisible()
    expect(readFileSync(template).equals(before)).toBe(true)
    const all = await words(join(folder, 'Lettera ai soci (2).docx'))
    expect(all).toContain('Gentile Anna Verdi')
    expect(all).toContain('Gentile Irene Fonti')
    expect(all).not.toContain('Luca')
    if (process.env.SHOT)
      writeFileSync(`${process.env.SHOT}/tutte.docx`, readFileSync(join(folder, 'Lettera ai soci (2).docx')))
    expect(ollama.questions).toHaveLength(0)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
