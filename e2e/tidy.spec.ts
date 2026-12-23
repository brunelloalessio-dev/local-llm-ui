// «Smista i Download» on forty made-up files in a made-up folder: never the real Downloads.
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ElectronApplication } from '@playwright/test'
import { expect, openEntry, test } from './app'

const answer = (app: ElectronApplication, path: string) =>
  app.evaluate(({ dialog }, filePath) => {
    dialog.showOpenDialog = (async () => ({
      canceled: false,
      filePaths: [filePath]
    })) as unknown as typeof dialog.showOpenDialog
  }, path)

/** Every file under a folder, with what is in it; links are named but not followed. */
const everything = (folder: string) =>
  (readdirSync(folder, { recursive: true, withFileTypes: true }) as import('node:fs').Dirent[])
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1))
    .sort()

test('forty files: those with a tick move, nothing is lost or written over, and undo puts all back', async ({
  fioca
}) => {
  const { app, window, ollama } = fioca
  // On Windows the temporary folder is inside AppData, which is refused on purpose: there a folder of the home is used.
  const base = process.platform === 'win32' ? homedir() : tmpdir()
  const root = realpathSync.native(mkdtempSync(join(base, 'fioca-e2e-tidy-')))
  try {
    const [from, to, outside] = ['Scaricati', 'Archivio', 'fuori'].map((name) => join(root, name))
    for (const folder of [from, to, outside, join(to, 'Casa')]) mkdirSync(folder)
    symlinkSync(outside, join(to, 'Viaggi'))
    const old = new Date(Date.now() - 40 * 86_400_000)
    const put = (name: string, words: string, when = old) => {
      writeFileSync(join(from, name), words)
      utimesSync(join(from, name), when, when)
    }
    // 25 bills, 6 installers, 6 photos, a second copy, and two the program must not list.
    for (let index = 1; index <= 25; index += 1)
      put(`doc_${100 + index}.txt`, `Bolletta della luce numero ${index}. Fornitura di energia per la casa, anno 2026.`)
    for (let index = 1; index <= 6; index += 1) put(`programma-${index}.dmg`, `installer ${index}`)
    for (let index = 1; index <= 6; index += 1) put(`IMG_${index}.jpg`, `photo ${index}`)
    put('doc_101 (1).txt', readFileSync(join(from, 'doc_101.txt'), 'utf8'))
    put('appena arrivato.txt', 'Questo file sta ancora arrivando dalla rete.', new Date())
    put('film.mp4.crdownload', 'a half')
    put('doc_999.txt', 'Biglietto del treno per Genova, viaggio del 3 marzo 2026, posto 12.')
    // The name of the first one is taken already.
    writeFileSync(join(to, 'Casa', 'Bolletta luce 1 2026.txt'), 'di prima')
    const before = everything(from)
    expect(before).toHaveLength(41)

    // The model answers five files at a time, in the order of the list.
    const listed = before.filter((name) => /^doc_\d+\.txt$/.test(name))
    const ids = [...readdirSync(from)]
      .filter((name) => !name.endsWith('.crdownload') && name !== 'appena arrivato.txt')
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    const rows = listed.map((name) => {
      const number = Number(/\d+/.exec(name)![0]) - 100
      const id = ids.indexOf(name) + 1
      if (name === 'doc_999.txt')
        return { numero: id, nome: 'Biglietto treno Genova', cartella: 'Viaggi', sicuro: true }
      // One with a year that is not in the text: no tick.
      const nome = number === 7 ? 'Bolletta luce 7 2031' : `Bolletta luce ${number} 2026`
      return { numero: id, nome, cartella: 'Casa', sicuro: true }
    })
    for (let at = 0; at < rows.length; at += 5) ollama.chores.push(JSON.stringify({ file: rows.slice(at, at + 5) }))

    await expect(window.locator('#messaggio')).toBeEnabled()
    await openEntry(window, 'Smista i Download')
    const sheet = window.getByRole('dialog', { name: 'Smista i Download' })
    // A folder of the system, or the home, is refused.
    await answer(app, homedir())
    await sheet.getByRole('button', { name: 'Scegli la cartella…' }).click()
    await expect(sheet.getByText(/^Questa cartella è troppo grande/)).toBeVisible()
    await answer(app, from)
    await sheet.getByRole('button', { name: 'Scegli la cartella…' }).click()
    await expect(sheet.getByText('Scaricati · 39 file')).toBeVisible()
    await answer(app, to)
    await sheet.getByRole('button', { name: 'Cambia: I file vanno in' }).click()
    await expect(sheet.getByText('Archivio', { exact: true })).toBeVisible()
    await sheet.getByRole('button', { name: 'Leggi i file' }).click()

    await expect(sheet.getByText('6 installer vecchi')).toBeVisible()
    await expect(sheet.getByText('1 copia doppia')).toBeVisible()
    await expect(sheet.getByRole('checkbox', { name: 'Sposta Bolletta luce 3 2026.txt' })).toBeChecked()
    await expect(sheet.getByRole('checkbox', { name: 'Sposta Bolletta luce 7 2031.txt' })).not.toBeChecked()
    await expect(sheet.getByRole('checkbox', { name: 'Sposta IMG_1.jpg' })).toBeDisabled()
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/tidy.png` })
    // 24 bills, 6 installers, the second copy and the ticket. Nothing has moved yet.
    expect(everything(from)).toEqual(before)
    await sheet.getByRole('button', { name: 'Sposta 32 file' }).click()
    // The folder that leads out of the one picked is refused: the ticket stays.
    await expect(
      sheet.getByText(
        'Spostati 31 file. 1 è rimasto dov’era: qualcosa è cambiato nel frattempo, o un programma lo tiene aperto.'
      )
    ).toBeVisible()
    expect(readdirSync(outside)).toEqual([])
    expect(existsSync(join(from, 'doc_999.txt'))).toBe(true)
    expect(readFileSync(join(to, 'Casa', 'Bolletta luce 1 2026.txt'), 'utf8')).toBe('di prima')
    expect(readFileSync(join(to, 'Casa', 'Bolletta luce 1 2026 (2).txt'), 'utf8')).toContain('numero 1.')
    expect(everything(join(from, 'Da buttare'))).toHaveLength(7)
    expect(everything(from).length + everything(to).length).toBe(41 + 1)

    // Undone from a sheet opened again.
    await window.keyboard.press('Escape')
    await openEntry(window, 'Smista i Download')
    await sheet.getByRole('button', { name: 'Annulla l’ultima volta' }).click()
    await expect(sheet.getByText('Rimessi a posto 31 file.')).toBeVisible()
    expect(everything(from)).toEqual(before)
    expect(everything(to)).toEqual([join('Casa', 'Bolletta luce 1 2026.txt')])
    expect(readdirSync(from)).not.toContain('Da buttare')
    await expect(sheet.getByRole('button', { name: 'Annulla l’ultima volta' })).toHaveCount(0)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
