// «Save the work» in a coding chat, on a real temporary repository: the secret stays out, the command is
// shown whole, and only the click makes the commit.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'
import { FAKE_MODEL } from './fakeOllama'

test.use({ extra: { settings: { defaultModel: FAKE_MODEL } } })

/**
 * Removes a temporary folder. On Windows the app, still open, can hold it: then it is left to the system's cleanup.
 *
 * @param folder - the folder to remove
 */
function removeFolder(folder: string): void {
  try {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  } catch (error) {
    if (process.platform !== 'win32') throw error
  }
}

test('the commit has the ticked files and the message, and the .env stays out', async ({ fioca }) => {
  const { app, window } = fioca
  const parent = realpathSync(mkdtempSync(join(tmpdir(), 'fioca-e2e-save-')))
  const repo = join(parent, 'demo')
  execFileSync('git', ['init', '-q', '-b', 'main', repo])
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim()
  git('config', 'user.email', 'prova@example.com')
  git('config', 'user.name', 'Prova')
  writeFileSync(join(repo, 'README.md'), '# Demo\n')
  git('add', '-A')
  git('commit', '-qm', 'first')
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [folder] })) as typeof dialog.showOpenDialog
  }, repo)
  try {
    await window.getByRole('tab', { name: 'Coding' }).click()
    await window.getByRole('button', { name: 'Aggiungi repo' }).click()
    const list = window.getByRole('navigation', { name: 'Coding' })
    await list.getByRole('button', { name: 'Nuova chat' }).click()
    writeFileSync(join(repo, 'README.md'), '# Demo\n\nUna riga in più.\n')
    writeFileSync(join(repo, '.env'), 'KEY=segreta\n')

    await window.getByRole('button', { name: 'Salva il lavoro' }).click()
    const sheet = window.getByRole('dialog', { name: 'Salva il lavoro' })
    await expect(sheet.getByRole('checkbox', { name: 'README.md' })).toBeChecked()
    await expect(sheet.getByText('.env: sembra un segreto, resta fuori')).toBeVisible()
    await sheet.getByRole('textbox', { name: 'Messaggio del commit' }).fill('Adds a line to the readme')
    await expect(
      sheet.getByText("git --literal-pathspecs commit -m 'Adds a line to the readme' -- README.md")
    ).toBeVisible()
    await sheet.getByRole('button', { name: 'Fai il commit' }).click()
    await expect(sheet.getByText('Commit fatto.')).toBeVisible()
    expect(git('log', '-1', '--format=%s')).toBe('Adds a line to the readme')
    expect(git('show', '--name-only', '--format=', 'HEAD')).toBe('README.md')
    expect(git('status', '--short')).toBe('?? .env')
  } finally {
    removeFolder(parent)
  }
})
