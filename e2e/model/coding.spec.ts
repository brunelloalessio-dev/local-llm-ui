// The Coding mode with a real model on a small TypeScript repository: the amber line and the errors of `tsc`.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { Page } from '@playwright/test'
import { expect, test } from '../app'
import { finished, lastAnswer, realSettings } from './real'

test.use({ extra: { settings: realSettings() } })

/** A repository with its own TypeScript and no check command. @returns its folder */
function makeRepo(): string {
  const repo = join(realpathSync(mkdtempSync(join(tmpdir(), 'fioca-model-repo-'))), 'demo')
  mkdirSync(join(repo, 'src'), { recursive: true })
  mkdirSync(join(repo, 'node_modules', '.bin'), { recursive: true })
  // The compiler is a program of its own for each kind of computer, in a package beside it.
  for (const name of ['typescript', '@typescript'])
    cpSync(resolve('node_modules', name), join(repo, 'node_modules', name), { recursive: true })
  symlinkSync('../typescript/bin/tsc', join(repo, 'node_modules/.bin/tsc'))
  writeFileSync(join(repo, '.gitignore'), 'node_modules\n')
  writeFileSync(
    join(repo, 'tsconfig.json'),
    '{ "compilerOptions": { "strict": true, "target": "es2022", "types": [] } }\n'
  )
  writeFileSync(
    join(repo, 'src/price.ts'),
    'export function price(amount: number): string {\n  return `${amount} euro`\n}\n'
  )
  writeFileSync(join(repo, 'src/total.ts'), "import { price } from './price'\n\nexport const total = price(12)\n")
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' })
  git('init', '-q', '-b', 'main')
  git('config', 'user.email', 'prova@example.com')
  git('config', 'user.name', 'Prova')
  git('add', '-A')
  git('commit', '-qm', 'first')
  return repo
}

/** Says yes to every card until the answer is over. @returns the commands that were asked */
async function sayYes(window: Page): Promise<string[]> {
  const asked: string[] = []
  const stop = window.getByRole('button', { name: 'Interrompi' })
  await stop.waitFor({ timeout: 20_000 }).catch(() => {})
  while (await stop.count()) {
    for (const name of ['Applica', 'Lancia']) {
      const yes = window.getByRole('button', { name, exact: true })
      if (await yes.count()) {
        if (name === 'Lancia') asked.push(await window.locator('main, body').first().innerText())
        await yes
          .last()
          .click({ timeout: 2000 })
          .catch(() => {})
      }
    }
    await window.waitForTimeout(400)
  }
  return asked
}

test('29, 30: a change that breaks the types is checked with the repository’s own tsc', async ({ fioca }) => {
  const { app, window } = fioca
  const repo = makeRepo()
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [folder] })) as typeof dialog.showOpenDialog
  }, repo)
  await window.getByRole('tab', { name: 'Coding' }).click()
  await window.getByRole('button', { name: 'Aggiungi repo' }).click()
  await window.getByRole('navigation', { name: 'Coding' }).getByRole('button', { name: 'Nuova chat' }).click()
  const box = window.getByRole('textbox', { name: 'Messaggio' })
  await box.fill('In src/total.ts cambia la riga del totale in: export const total: number = price(12)')
  await box.press('Enter')
  const asked = await sayYes(window)
  await finished(window, 'cambia la riga del totale')
  expect(readFileSync(join(repo, 'src/total.ts'), 'utf8')).toContain('total: number')
  expect(asked.some((text) => text.includes('node_modules/.bin/tsc --noEmit'))).toBe(true)
  const saved = await lastAnswer(window)
  // It talks about that error, and there is no amber line: the file was written.
  expect(saved.content).toMatch(/`?string`?[\s\S]*`?number`?|`?number`?[\s\S]*`?string`?/)
  expect(saved.unwritten).toBeUndefined()
  await expect(window.getByText('Nessun file è stato scritto in questo giro')).toHaveCount(0)
})
