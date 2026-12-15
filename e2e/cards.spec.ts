// The cards that ask before doing something: a revised text, a script to run, changes to a file.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'

const LONG = 'Ciao Mario, ti scrivo per il preventivo di ieri. '.repeat(8)

test('a revised text opens in the panel, and each change is decided there', async ({ fioca }) => {
  const { window, ollama } = fioca
  ollama.replies.push(
    { tool: 'proponi_revisione', args: { testo: LONG.replace('Ciao', 'Buongiorno') } },
    'Ho reso più formale il saluto.'
  )
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill(`Rendi più formale questo testo: ${LONG}`)
  await box.press('Enter')
  await expect(window.getByText('Ho reso più formale il saluto.')).toBeVisible()
  await expect(window.getByText('modifica proposta')).toBeVisible()
  await window.getByRole('button', { name: 'Apri la revisione' }).click()
  const panel = window.getByRole('complementary', { name: 'Revisione' })
  await expect(panel.getByText('0 di 1 decise')).toBeVisible()
  await panel.getByRole('button', { name: 'Accetta questa modifica' }).click()
  await expect(panel.getByText('1 di 1 decise')).toBeVisible()
  await panel.getByRole('button', { name: 'Rimetti in attesa' }).click()
  await expect(panel.getByText('0 di 1 decise')).toBeVisible()
})

test.describe('a script', () => {
  test.skip(process.platform === 'win32', 'the Python of the Mac')
  test.use({ extra: { settings: { codeRunOn: true, pythonPath: '/usr/bin/python3' } } })

  test('runs only after «Esegui» and shows what it printed', async ({ fioca }) => {
    const { window, ollama } = fioca
    ollama.replies.push({ tool: 'esegui_codice', args: { codice: 'print(2**10)' } }, 'Ecco il programma.')
    const box = window.getByRole('textbox', { name: 'Messaggio' })
    await box.fill('Quanto fa 2 alla 10?')
    await box.press('Enter')
    await expect(window.getByText('Eseguire questo programma?')).toBeVisible()
    await expect(window.getByText('1024', { exact: true })).toBeHidden()
    await window.getByRole('button', { name: 'Esegui', exact: true }).click()
    await expect(window.getByText('1024', { exact: true })).toBeVisible()
    // The result goes to the model with the next message, once.
    ollama.replies.push('Fa 1024.')
    await box.fill('Grazie')
    await box.press('Enter')
    await expect(window.getByText('Fa 1024.')).toBeVisible()
    expect(ollama.contexts.at(-1)).toContain('Uscita:\\n1024')
  })
})

test.describe('a JavaScript script', () => {
  // No Python here: JavaScript runs inside Fioca, so this test runs on every computer.
  test.use({ extra: { settings: { codeRunOn: true, pythonPath: '' } } })

  test('runs inside Fioca only after «Esegui», with no network', async ({ fioca }) => {
    const { window, ollama } = fioca
    const code = 'console.log(typeof fetch, [3, 1, 2].sort().join("-"))'
    ollama.replies.push({ tool: 'esegui_codice', args: { codice: code, linguaggio: 'javascript' } }, 'Ecco.')
    const box = window.getByRole('textbox', { name: 'Messaggio' })
    await box.fill('Ordina 3, 1, 2')
    await box.press('Enter')
    await expect(window.getByText('Gira dentro Fioca, senza rete')).toBeVisible()
    await window.getByRole('button', { name: 'Esegui', exact: true }).click()
    await expect(window.getByText('undefined 1-2-3', { exact: true })).toBeVisible()
  })
})

test.describe('changes to a file', () => {
  test.use({ extra: { settings: { filesWriteOn: true } } })

  test('are written only after «Applica», and «Annulla» puts the old text back', async ({ fioca }) => {
    const { app, window, ollama } = fioca
    const folder = mkdtempSync(join(tmpdir(), 'fioca-e2e-file-'))
    const file = join(folder, 'note.txt')
    writeFileSync(file, 'La spesa: pane e latte.\n')
    // The window asks before reading a file: here the answer is «Consenti».
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = (async () => ({ response: 0, checkboxChecked: false })) as typeof dialog.showMessageBox
    })
    try {
      ollama.replies.push(
        {
          tool: 'proponi_modifiche',
          args: { modifiche: [{ file: 'note.txt', trova: 'pane e latte', sostituisci: 'pane, latte e uova' }] }
        },
        'Ho proposto una modifica.'
      )
      const box = window.getByRole('textbox', { name: 'Messaggio' })
      await box.fill(`Aggiungi le uova in ${file}`)
      await box.press('Enter')
      await expect(window.getByText('Modifiche proposte · 1 file')).toBeVisible()
      expect(readFileSync(file, 'utf8')).toBe('La spesa: pane e latte.\n')
      await window.getByRole('button', { name: 'Vedi' }).click()
      await expect(window.getByText('− pane e latte')).toBeVisible()
      await window.getByRole('dialog').getByRole('button', { name: 'Chiudi' }).click()
      await window.getByRole('button', { name: 'Applica', exact: true }).click()
      await expect(window.getByText('Modifiche applicate.')).toBeVisible()
      expect(readFileSync(file, 'utf8')).toBe('La spesa: pane, latte e uova.\n')
      await window.getByRole('button', { name: 'Annulla', exact: true }).click()
      await expect(window.getByText('Modifiche annullate', { exact: false })).toBeVisible()
      expect(readFileSync(file, 'utf8')).toBe('La spesa: pane e latte.\n')
    } finally {
      rmSync(folder, { recursive: true, force: true })
    }
  })
})
