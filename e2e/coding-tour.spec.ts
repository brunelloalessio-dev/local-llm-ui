// The first idea of a new coding chat: the button is short, what is sent asks for a full tour with a drawing.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from './app'
import { FAKE_MODEL } from './fakeOllama'

test.use({ extra: { settings: { defaultModel: FAKE_MODEL } } })

/** As a real model drew it: a file with its extension inside a cylinder must not break the drawing. */
const DRAWING = [
  'graph TD',
  '    A[Utente/CLI] --> B[src/main.js]',
  '    B --> C[src/store.js]',
  '    B --> D[src/schedule.js]',
  '    C <--> E[(plants.json)]'
].join('\n')

test('«Explain how this repo is made» asks for a tour, and its drawing is drawn', async ({ fioca }) => {
  const { app, window, ollama } = fioca
  const repo = join(realpathSync(mkdtempSync(join(tmpdir(), 'fioca-e2e-tour-'))), 'demo')
  execFileSync('git', ['init', '-q', '-b', 'main', repo])
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [folder] })) as typeof dialog.showOpenDialog
  }, repo)
  await window.getByRole('tab', { name: 'Coding' }).click()
  await window.getByRole('button', { name: 'Aggiungi repo' }).click()
  await window.getByRole('navigation', { name: 'Coding' }).getByRole('button', { name: 'Nuova chat' }).click()
  // ! Until the new chat is open the box is still that of the one before: what is written there stays there.
  await expect(window.getByRole('heading', { name: 'Cosa facciamo su demo?' })).toBeVisible()
  ollama.replies.push(`Dice quali piante annaffiare.\n\n\`\`\`mermaid\n${DRAWING}\n\`\`\``)
  await window.getByRole('button', { name: 'Spiegami com’è fatta questa repo', exact: true }).click()
  await expect(window.getByText('a chi non l’ha mai vista').first()).toBeVisible()
  await expect(window.locator('article svg[id^="diagram-"]').first()).toBeVisible()
  await expect(window.locator('article svg').getByText('plants.json')).toBeVisible()
})
