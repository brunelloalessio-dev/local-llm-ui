// «Explain how this repo is made» with a real model, on a small made-up repository: what it does, where to
// start reading, a drawing that is drawn, and no file that does not exist.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, test } from '../app'
import { finished, realSettings } from './real'

test.use({ extra: { settings: realSettings() } })

/** The made-up project: a command that keeps the watering days of the plants. */
const FILES: Record<string, string> = {
  'README.md':
    '# Annaffia\n\nDice quali piante annaffiare oggi, dalla riga di comando.\n\nProva: `node src/main.js oggi`. Test: `node --test`.\n',
  'package.json': '{ "name": "annaffia", "type": "module", "scripts": { "test": "node --test" } }\n',
  'src/main.js':
    "import { loadPlants, savePlants } from './store.js'\nimport { duePlants, water } from './schedule.js'\n\nconst [command, name] = process.argv.slice(2)\nconst plants = loadPlants()\nif (command === 'oggi') for (const plant of duePlants(plants, new Date())) console.log(plant.name)\nif (command === 'fatto') savePlants(water(plants, name, new Date()))\n",
  'src/schedule.js':
    'const DAY = 86_400_000\n\nexport function duePlants(plants, today) {\n  return plants.filter((plant) => today - new Date(plant.last) >= plant.every * DAY)\n}\n\nexport function water(plants, name, today) {\n  return plants.map((plant) => (plant.name === name ? { ...plant, last: today.toISOString() } : plant))\n}\n',
  'src/store.js':
    "import { readFileSync, writeFileSync } from 'node:fs'\n\nconst FILE = 'plants.json'\n\nexport const loadPlants = () => JSON.parse(readFileSync(FILE, 'utf8'))\nexport const savePlants = (plants) => writeFileSync(FILE, JSON.stringify(plants, null, 2))\n",
  'plants.json': '[{ "name": "basilico", "every": 1, "last": "2026-01-01" }]\n',
  'test/schedule.test.js':
    "import assert from 'node:assert/strict'\nimport { test } from 'node:test'\nimport { duePlants } from '../src/schedule.js'\n\ntest('a plant is due after its days', () => {\n  const plants = [{ name: 'basilico', every: 1, last: '2026-01-01' }]\n  assert.equal(duePlants(plants, new Date('2026-01-03')).length, 1)\n})\n"
}

/** Writes the project in a temporary folder, with one commit. @returns its folder */
function makeRepo(): string {
  const repo = join(realpathSync(mkdtempSync(join(tmpdir(), 'fioca-model-tour-'))), 'annaffia')
  for (const [path, text] of Object.entries(FILES)) {
    mkdirSync(dirname(join(repo, path)), { recursive: true })
    writeFileSync(join(repo, path), text)
  }
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' })
  git('init', '-q', '-b', 'main')
  git('config', 'user.email', 'prova@example.com')
  git('config', 'user.name', 'Prova')
  git('add', '-A')
  git('commit', '-qm', 'first')
  return repo
}

test('the first idea of a coding chat explains the repository, with a drawing and only real files', async ({
  fioca
}) => {
  const { app, window } = fioca
  const repo = makeRepo()
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [folder] })) as typeof dialog.showOpenDialog
  }, repo)
  await window.getByRole('tab', { name: 'Coding' }).click()
  await window.getByRole('button', { name: 'Aggiungi repo' }).click()
  await window.getByRole('navigation', { name: 'Coding' }).getByRole('button', { name: 'Nuova chat' }).click()
  await window.getByRole('button', { name: 'Spiegami com’è fatta questa repo' }).click()
  const { content } = await finished(window, 'spiegami la repo')
  console.log(content)
  expect(content).toMatch(/piant/i)
  expect(content).toMatch(/src\/main\.js/)
  expect(content).toMatch(/node --test|npm test/)
  // Every path it names is there: the last part is enough, a file can be named without its folder.
  const names = Object.keys(FILES).map((path) => path.split('/').at(-1))
  const named = [...content.matchAll(/[\w./-]+\.(?:js|json|md)\b/g)].map(([path]) => path)
  expect(named.filter((path) => !existsSync(join(repo, path)) && !names.includes(path))).toEqual([])
  expect(content).toContain('```mermaid')
  await expect(window.locator('article svg[id^="diagram-"]').first()).toBeVisible()
  if (process.env.SHOT) await window.screenshot({ path: `${process.env.SHOT}/repo-tour.png` })
})
