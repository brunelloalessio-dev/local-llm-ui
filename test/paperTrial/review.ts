// Not a test file: the trial of «Rileggi» with a real model, on six invented changes: four break something, two are good.
// Asked: at least three of the four found, and no more than one doubt too many for each change.
// ! It turns the model on: ask before running it. `npm run prova-rileggi -- [model]`
import { askOnce, unloadModel } from '../../src/main/ollama'
import { getSettings } from '../../src/main/store'
import { doubtsQuestion, doubtsRead, DOUBTS_SCHEMA, DOUBTS_SYSTEM } from '../../src/shared/diffReview'
import { DOUBT_TIMEOUT_MS } from '../../src/shared/limits'
import { lineDiff } from '../../src/shared/lineDiff'

/** A change; `wrong` is on the row that breaks something, missing when the change is good. */
type TrialChange = { path: string; before: string; after: string; wrong?: RegExp }

const CHANGES: TrialChange[] = [
  {
    path: 'src/total.js',
    before: `// The sum of the prices of a cart; 0 for an empty one.\nexport function total(items) {\n  return items.reduce((sum, item) => sum + item.price, 0)\n}\n`,
    after: `// The sum of the prices of a cart; 0 for an empty one.\nexport function total(items) {\n  return items.reduce((sum, item) => sum + item.price)\n}\n`,
    wrong: /reduce/
  },
  {
    path: 'src/pages.ts',
    before: `/** The items of a page, from 1. */\nexport function pageOf<T>(items: T[], page: number, size: number): T[] {\n  const start = (page - 1) * size\n  return items.slice(start, start + size)\n}\n`,
    after: `/** The items of a page, from 1. */\nexport function pageOf<T>(items: T[], page: number, size: number): T[] {\n  const start = page * size\n  const end = start + size\n  return items.slice(start, end)\n}\n`,
    wrong: /page \* size/
  },
  {
    path: 'src/save.ts',
    before: `import { writeFile } from 'node:fs/promises'\n\n/** Saves the settings, then tells the window. */\nexport async function save(path: string, settings: object, tell: () => void) {\n  await writeFile(path, JSON.stringify(settings))\n  tell()\n}\n`,
    after: `import { mkdir, writeFile } from 'node:fs/promises'\nimport { dirname } from 'node:path'\n\n/** Saves the settings, then tells the window. */\nexport async function save(path: string, settings: object, tell: () => void) {\n  mkdir(dirname(path), { recursive: true })\n  await writeFile(path, JSON.stringify(settings))\n  tell()\n}\n`,
    wrong: /mkdir\(dirname/
  },
  {
    path: 'app/access.py',
    before: `def can_edit(user, doc):\n    """The owner and the admins can edit; nobody can edit a locked document."""\n    if doc.locked:\n        return False\n    return user.is_admin or user.id == doc.owner_id\n`,
    after: `def can_edit(user, doc):\n    """The owner and the admins can edit; nobody can edit a locked document."""\n    if user.is_admin or user.id == doc.owner_id:\n        return True\n    return not doc.locked\n`,
    wrong: /return True|not doc\.locked|is_admin/
  },
  {
    path: 'src/name.ts',
    before: `/** The first name, in capitals at the start. */\nexport function firstName(full: string): string {\n  const first = full.split(' ')[0]\n  return first.charAt(0).toUpperCase() + first.slice(1)\n}\n`,
    after: `/** The first name, in capitals at the start. */\nexport function firstName(full: string): string {\n  const [first = ''] = full.trim().split(/\\s+/)\n  return first.charAt(0).toUpperCase() + first.slice(1)\n}\n`
  },
  {
    path: 'src/retry.ts',
    before: `/** Tries three times, then throws the last error. */\nexport async function retry<T>(work: () => Promise<T>): Promise<T> {\n  let last: unknown\n  for (let turn = 0; turn < 3; turn += 1) {\n    try {\n      return await work()\n    } catch (error) {\n      last = error\n    }\n  }\n  throw last\n}\n`,
    after: `/** How many times \`retry\` tries. */\nconst TURNS = 3\n\n/** Tries three times, then throws the last error. */\nexport async function retry<T>(work: () => Promise<T>): Promise<T> {\n  let last: unknown\n  for (let turn = 0; turn < TURNS; turn += 1) {\n    try {\n      return await work()\n    } catch (error) {\n      last = error\n    }\n  }\n  throw last\n}\n`
  }
]

const [model = 'gemma4:26b-a4b-it-qat'] = process.argv.slice(2)
const settings = { ...getSettings(), ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
let found = 0
let worst = 0
const started = Date.now()
for (const { path, before, after, wrong } of CHANGES) {
  const change = { path, diff: lineDiff(before, after), added: 0, removed: 0 }
  const raw = await askOnce(
    settings,
    model,
    DOUBTS_SYSTEM,
    doubtsQuestion(change, after, 'italiano'),
    AbortSignal.timeout(DOUBT_TIMEOUT_MS),
    DOUBTS_SCHEMA
  ).catch(() => '')
  const doubts = doubtsRead(raw, change) ?? []
  const right = wrong ? doubts.filter(({ row }) => wrong.test(row)) : []
  if (right.length) found += 1
  worst = Math.max(worst, doubts.length - right.length)
  console.log(
    `\n${path}: ${wrong ? (right.length ? 'FOUND' : 'MISSED') : 'good'} · ${doubts.length - right.length} too many`
  )
  for (const { row, text } of doubts) console.log(`  ${row.replace('\t', ' ')}\n    ${text}`)
}
console.log(`\nFOUND ${found}/4 · MOST TOO MANY ${worst} · ${((Date.now() - started) / 1000).toFixed(0)} s`)
await unloadModel(settings, model).catch(() => undefined)
