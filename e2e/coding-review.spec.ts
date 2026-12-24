// «Rileggi» on the changes of a coding chat: a doubt under its line, sent to the chat or taken away; nothing is written.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'
import { FAKE_MODEL } from './fakeOllama'

test.use({ extra: { settings: { defaultModel: FAKE_MODEL } } })

/** Removes a folder. On Windows git may still hold it: then it is left to the cleaning of the system. */
function removeFolder(folder: string): void {
  try {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  } catch (error) {
    if (process.platform !== 'win32') throw error
  }
}

test('a doubt is under its line, «Correggi» asks for it in the chat and «Va bene» takes it away', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const parent = realpathSync(mkdtempSync(join(tmpdir(), 'fioca-e2e-review-')))
  const repo = join(parent, 'demo')
  const file = join(repo, 'total.js')
  try {
    execFileSync('git', ['init', '-q', '-b', 'main', repo])
    const run = (...args: string[]) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' })
    run('config', 'user.email', 'prova@example.com')
    run('config', 'user.name', 'Prova')
    writeFileSync(file, 'const a = 1\nconst b = 2\n')
    run('add', '-A')
    run('commit', '-qm', 'first')
    await app.evaluate(({ dialog }, folder) => {
      dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [folder] })) as typeof dialog.showOpenDialog
    }, repo)
    await window.getByRole('tab', { name: 'Coding' }).click()
    await window.getByRole('button', { name: 'Aggiungi repo' }).click()
    await window.getByRole('navigation', { name: 'Coding' }).getByRole('button', { name: 'Nuova chat' }).click()
    // ! Until the new chat is open the box is still that of the one before: what is written there stays there.
    await expect(window.getByRole('heading', { name: 'Cosa facciamo su demo?' })).toBeVisible()
    ollama.replies.push(
      { tool: 'scrivi_file', args: { percorso: 'total.js', contenuto: 'const a = 10\nconst b = 20\n' } },
      'Fatto.'
    )
    const box = window.getByRole('textbox', { name: 'Messaggio' })
    await box.fill('Cambia i numeri')
    await box.press('Enter')
    await window.getByRole('button', { name: 'Applica', exact: true }).click()
    await expect(window.getByText('Fatto.')).toBeVisible()

    await window
      .getByRole('button', { name: /^Modifiche/ })
      .first()
      .click()
    const sheet = window.getByRole('dialog', { name: 'Modifiche di questa chat' })
    const doubt = (codice: string, problema: string) => ({ riga: 1, codice, esempio: 'a vale 10', problema })
    ollama.chores.push(
      JSON.stringify({
        prima: '',
        adesso: '',
        casi: [],
        dubbi: [
          doubt('const a = 10', 'Prima era 1.'),
          doubt('const b = 20', 'Prima era 2.'),
          // A line that is not in the change.
          doubt('const c = 30', 'Questa riga non esiste.')
        ]
      })
    )
    await sheet.getByRole('button', { name: 'Rileggi' }).click()
    await expect(sheet.getByText('2 dubbi.')).toBeVisible()
    await expect(sheet.getByText('Prima era 1.')).toBeVisible()
    await expect(sheet.getByText('Questa riga non esiste.')).toHaveCount(0)
    if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/coding-review.png` })
    await sheet.getByRole('button', { name: 'Va bene' }).first().click()
    await expect(sheet.getByText('Prima era 1.')).toHaveCount(0)

    // Asking for the other one closes the sheet and sends the message; nothing is written by itself.
    ollama.replies.push('Controllo.')
    await sheet.getByRole('button', { name: 'Correggi' }).click()
    await expect(sheet).toHaveCount(0)
    await expect(window.getByText('Controllo.')).toBeVisible()
    expect(ollama.questions.at(-1)).toContain('In `total.js`, riga 2:')
    expect(ollama.questions.at(-1)).toContain('Prima era 2.')
    expect(readFileSync(file, 'utf8')).toBe('const a = 10\nconst b = 20\n')
  } finally {
    removeFolder(parent)
  }
})
