// The Coding mode on a real git repository in a temporary folder: adding it, a new coding chat with
// Bit, a write that waits for «Applica», the record of actions and its undo.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'
import { FAKE_MODEL } from './fakeOllama'

// A new chat takes the default model, which the fake server must know.
test.use({ extra: { settings: { defaultModel: FAKE_MODEL } } })

/**
 * A small repository with one commit.
 *
 * @returns its folder
 */
function makeRepo(): string {
  const parent = realpathSync(mkdtempSync(join(tmpdir(), 'fioca-e2e-coding-')))
  const repo = join(parent, 'demo')
  execFileSync('git', ['init', '-q', '-b', 'main', repo])
  const run = (...args: string[]) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' })
  run('config', 'user.email', 'prova@example.com')
  run('config', 'user.name', 'Prova')
  writeFileSync(join(repo, 'README.md'), '# Demo\n')
  run('add', '-A')
  run('commit', '-qm', 'first')
  return repo
}

/**
 * Removes the temporary folder of a repository. On Windows the app, still open, can hold a handle
 * on it (a git process, a watcher): the folder is then left to the system's temporary cleanup.
 *
 * @param repo - the repository made by {@link makeRepo}
 */
function removeRepo(repo: string): void {
  try {
    rmSync(join(repo, '..'), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  } catch (error) {
    if (process.platform !== 'win32') throw error
  }
}

test('a coding chat writes a file only after «Applica», and the record undoes it', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const repo = makeRepo()
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [folder] })) as typeof dialog.showOpenDialog
  }, repo)
  try {
    await window.getByRole('tab', { name: 'Coding' }).click()
    await window.getByRole('button', { name: 'Aggiungi repo' }).click()
    const list = window.getByRole('navigation', { name: 'Coding' })
    await expect(list.getByText('demo', { exact: true })).toBeVisible()
    await expect(list.getByText('⎇ main')).toBeVisible()
    await list.getByRole('button', { name: 'Nuova chat' }).click()
    await expect(window.getByRole('heading', { name: 'Cosa facciamo su demo?' })).toBeVisible()
    await expect(window.locator('svg.bit')).toBeVisible()

    ollama.replies.push(
      { tool: 'scrivi_file', args: { percorso: 'nota.txt', contenuto: 'ciao\n' } },
      'Ho scritto il file.'
    )
    const box = window.getByRole('textbox', { name: 'Messaggio' })
    await box.fill('Scrivi una nota')
    await box.press('Enter')
    await expect(window.getByText('Scrivere questo file?')).toBeVisible()
    expect(existsSync(join(repo, 'nota.txt'))).toBe(false)
    await window.getByRole('button', { name: 'Applica', exact: true }).click()
    await expect(window.getByText('Ho scritto il file.')).toBeVisible()
    expect(readFileSync(join(repo, 'nota.txt'), 'utf8')).toBe('ciao\n')
    expect(ollama.systems.at(-1)).toContain('repository «demo»')
    await expect(window.getByRole('button', { name: /main · 1 modifica/ }).first()).toBeVisible()

    await window.getByRole('button', { name: 'Modifiche di questa chat' }).click()
    const review = window.getByRole('dialog', { name: 'Modifiche di questa chat' })
    await review.getByRole('button', { name: /nota\.txt \+1/ }).click()
    await expect(review.getByText('ciao')).toBeVisible()
    await window.screenshot({ path: process.env.FIOCA_SHOT ?? 'test-results/changes.png' })
    await review.getByRole('button', { name: 'Chiudi' }).click()

    await window.getByRole('button', { name: 'Registro delle azioni' }).click()
    await window.getByRole('button', { name: 'Annulla' }).click()
    await expect.poll(() => existsSync(join(repo, 'nota.txt'))).toBe(false)
  } finally {
    removeRepo(repo)
  }
})

test('a coding chat never offers Web, and a path outside the repository is refused', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const repo = makeRepo()
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [folder] })) as typeof dialog.showOpenDialog
  }, repo)
  try {
    await window.getByRole('tab', { name: 'Coding' }).click()
    await window.getByRole('button', { name: 'Aggiungi repo' }).click()
    await window.getByRole('navigation', { name: 'Coding' }).getByRole('button', { name: 'Nuova chat' }).click()
    // Before the new chat is open the box still belongs to the one before, and keeps what is typed as its draft.
    await expect(window.getByRole('heading', { name: 'Cosa facciamo su demo?' })).toBeVisible()
    ollama.replies.push(
      { tool: 'scrivi_file', args: { percorso: '../fuori.txt', contenuto: 'x' } },
      'Non ci sono riuscito.'
    )
    const box = window.getByRole('textbox', { name: 'Messaggio' })
    await box.fill('Scrivi fuori')
    await box.press('Enter')
    await expect(window.getByRole('button', { name: /^(Ricerca web|Web)$/ })).toBeHidden()
    await expect(window.getByText('Non ci sono riuscito.')).toBeVisible()
    await expect(window.getByText('Scrivere questo file?')).toBeHidden()
    expect(existsSync(join(repo, '..', 'fuori.txt'))).toBe(false)
    expect(ollama.contexts.at(-1)).toContain('Percorso non consentito')
  } finally {
    removeRepo(repo)
  }
})
