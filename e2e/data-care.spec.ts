// Settings › Data on a real folder: a full disk, the copy reopened to check it, the export without Fioca.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ElectronApplication, Page } from '@playwright/test'
import { expect, SEEDED_TITLE, test } from './app'

/** Opens Settings › Data. @returns the sheet */
async function openData(window: Page) {
  await window.getByRole('button', { name: 'Impostazioni' }).click()
  const sheet = window.locator('form.sheet-panel')
  await sheet.getByRole('navigation').getByRole('button', { name: 'Dati', exact: true }).click()
  return sheet
}

/** Makes the system's folder dialog answer at once. */
const pickFolder = (app: ElectronApplication, folder: string) =>
  app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [path] })) as typeof dialog.showOpenDialog
  }, folder)

test('the disk line says how much is left, and that it is nearly full under the limit', async ({ fioca }) => {
  const { app, window } = fioca
  let sheet = await openData(window)
  await expect(sheet.getByText(/(Liberi: |Quasi pieno: restano )[\d.,]+ [KMGT]B/)).toBeVisible()
  await sheet.getByRole('button', { name: 'Chiudi', exact: true }).click()
  // The real disk is not filled: only what the system answers changes.
  await app.evaluate(() => {
    const disk = process.getBuiltinModule('node:fs/promises') as unknown as Record<string, unknown>
    disk.statfs = async () => ({ bavail: 3 * 1024 ** 2, bsize: 1024 })
  })
  sheet = await openData(window)
  await expect(sheet.getByText(/Quasi pieno: restano 3(,\d)? GB/)).toBeVisible()
})

test('the copy just written is opened again and its chats are counted', async ({ fioca }) => {
  const { app, window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-copies-'))
  await pickFolder(app, folder)
  let sheet = await openData(window)
  await sheet.getByRole('button', { name: 'Scegli la cartella' }).click()
  await expect(sheet.getByText(`Cartella: ${folder}`)).toBeVisible()
  await sheet.getByRole('button', { name: 'Salva', exact: true }).click()
  await expect(sheet).toBeHidden()
  sheet = await openData(window)
  await expect(sheet.getByText(/^Ultima copia: .*Riaperta: dentro c’è 1 chat\.$/)).toBeVisible()
  expect(readdirSync(folder).length).toBeGreaterThan(0)
  rmSync(folder, { recursive: true, force: true })
})

test('the export is a folder that is read without Fioca', async ({ fioca }) => {
  const { app, window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-export-'))
  await pickFolder(app, folder)
  const sheet = await openData(window)
  await sheet.getByRole('button', { name: 'Esporta…' }).click()
  await expect(sheet.getByText(/^Fatto: /)).toBeVisible()
  const [made] = readdirSync(folder)
  const files = readdirSync(join(folder, made), { recursive: true }).map(String)
  expect(files.some((name) => /LEGGIMI/.test(name))).toBe(true)
  const chat = files.find((name) => /^chat.*\.md$/.test(name))!
  const text = readFileSync(join(folder, made, chat), 'utf8')
  expect(text).toContain(SEEDED_TITLE)
  expect(text).toContain('Una lente raccoglie la luce della lampada in un fascio.')
  rmSync(folder, { recursive: true, force: true })
})
