// Two things that read files picked in a dialog: a whole folder added to a project's documents, and an export
// from ChatGPT brought in as chats. The dialogs are replaced by ones that answer with a path.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'

test('a folder is added with its subfolders and says what it left out', async ({ fioca }) => {
  const { app, window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-folder-'))
  mkdirSync(join(folder, 'polizze'))
  writeFileSync(join(folder, 'listino.txt'), 'Prezzo del filo: 12 euro')
  writeFileSync(join(folder, 'polizze', 'casa.txt'), 'La polizza casa scade il 3 marzo')
  writeFileSync(join(folder, 'foto.jpg'), 'not a text')
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [path] })) as typeof dialog.showOpenDialog
  }, folder)

  const sheet = window.getByRole('dialog')
  await window.getByRole('button', { name: 'Nuovo progetto' }).click()
  await sheet.getByRole('textbox', { name: 'Nome' }).fill('Casa')
  await sheet.getByRole('button', { name: 'Crea' }).click()
  await window.getByRole('button', { name: 'Azioni del progetto Casa' }).click()
  await window.getByRole('menuitem', { name: 'Documenti…' }).click()
  await sheet.getByRole('button', { name: 'Aggiungi una cartella…' }).click()
  await expect(sheet.getByText('Aggiunti 2 file. Saltati 1.')).toBeVisible()
  await expect(sheet.getByText('polizze/casa.txt')).toBeVisible()
  await expect(sheet.getByText('listino.txt')).toBeVisible()
  await sheet.getByText('Vedi cosa è stato saltato').click()
  await expect(sheet.getByText('1 file di un tipo che Fioca non legge')).toBeVisible()
})

test('the chats of a ChatGPT export come in once, in the project «Importate»', async ({ fioca }) => {
  const { app, window } = fioca
  const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-import-'))
  const file = join(folder, 'conversations.json')
  const node = (id: string, parent: string | null, role: string, text: string) => ({
    id,
    parent,
    message: { author: { role }, create_time: Date.now() / 1000, content: { content_type: 'text', parts: [text] } }
  })
  writeFileSync(
    file,
    JSON.stringify([
      {
        title: 'Orari dei traghetti',
        conversation_id: 'c1',
        create_time: Date.now() / 1000,
        update_time: Date.now() / 1000,
        current_node: 'a1',
        mapping: {
          u1: node('u1', null, 'user', 'A che ora parte il traghetto?'),
          a1: node('a1', 'u1', 'assistant', 'Alle 9.')
        }
      }
    ])
  )
  await app.evaluate(({ dialog }, path) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [path] })) as typeof dialog.showOpenDialog
  }, file)

  await window.getByRole('button', { name: 'Impostazioni' }).click()
  const sheet = window.getByRole('dialog')
  await sheet.getByRole('navigation').getByRole('button', { name: 'Dati' }).click()
  await sheet.getByRole('button', { name: 'Importa…' }).click()
  await expect(sheet.getByText('Da ChatGPT: aggiunta 1 chat nel progetto «Importate».')).toBeVisible()
  await sheet.getByRole('button', { name: 'Importa…' }).click()
  await expect(sheet.getByText('Da ChatGPT non c’è niente di nuovo.')).toBeVisible()
  await expect(sheet.getByText('1 era già stata importata.')).toBeVisible()
})
