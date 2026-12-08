// The only implementation of the file rules in AGENTS.md. `npm run controlla` runs it on the whole
// repository, and the Claude Code hook runs it on the file just written.
// Idea taken from Truck Track, same author.
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const MAX_LINES = 450

const FOLDERS = ['src', 'test', 'scripts', 'python', '.claude/hooks']
const CODE = /\.(tsx?|[cm]?js|css|html|py|swift)$/
const SKIPPED = new Set(['node_modules', '__pycache__'])

// Files that broke a rule when the rules arrived. This list can only get shorter:
// test/guardrails.test.mjs refuses new entries and bigger numbers.
export const EXCEPTIONS = {
  'src/main/chat.ts': { lines: 671 },
  'src/main/store.ts': { lines: 673 },
  'src/renderer/src/App.tsx': { lines: 1087 },
  'src/renderer/src/components/Accesso.tsx': { components: 2 },
  'src/renderer/src/components/AutomazioniFoglio.tsx': { components: 3 },
  'src/renderer/src/components/ChatPane.tsx': { lines: 1218, components: 13 },
  'src/renderer/src/components/CodiceQR.tsx': { components: 2 },
  'src/renderer/src/components/Composer.tsx': { lines: 468, components: 3 },
  'src/renderer/src/components/LuceNuovaChat.tsx': { components: 2 },
  'src/renderer/src/components/MarkdownView.tsx': { components: 2 },
  'src/renderer/src/components/Preparazione.tsx': { components: 2 },
  'src/renderer/src/components/Scadenze.tsx': { components: 2 },
  'src/renderer/src/components/SettingsModal.tsx': { lines: 740, components: 7 },
  'src/renderer/src/components/Sidebar.tsx': { lines: 493 },
  'src/renderer/src/components/Telefono.tsx': { components: 3 },
  'src/renderer/src/index.css': { lines: 779 },
  'src/renderer/src/main.tsx': { name: 'Root' }
}

export const toPosix = (path) => path.replaceAll('\\', '/')

export const isGuarded = (file) => {
  const parts = toPosix(file).split('/')
  if (parts.some((part) => SKIPPED.has(part)) || !CODE.test(file)) return false
  return parts.length === 1 || FOLDERS.some((folder) => toPosix(file).startsWith(`${folder}/`))
}

// Counted like `wc -l`, so the numbers match what anyone can check by hand.
export const countLines = (text) => (text === '' ? 0 : text.split('\n').length - (text.endsWith('\n') ? 1 : 0))

// Only declarations at the start of a line. A lowercase letter is required, so that constants
// such as `URL_RE` are not taken for components. Components declared inside another one are
// not seen: that stays a job for whoever reviews.
const DECLARATIONS = [
  /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|class)\s+([A-Z]\w*)/gm,
  /^(?:export\s+)?const\s+([A-Z]\w*)\s*(?::[^=\n]+)?=\s*(?:memo\b|forwardRef\b|lazy\b|function\b|(?:async\s+)?(?:\(|\w+\s*=>))/gm,
  /^export\s+default\s+(?:memo|forwardRef)\(\s*(?:function\s+)?([A-Z]\w*)/gm
]

export const componentsIn = (source) => [
  ...new Set(DECLARATIONS.flatMap((pattern) => [...source.matchAll(pattern)].map((match) => match[1])).filter((name) => /[a-z]/.test(name)))
]

/** What a file does against the rules: `lines`, `components` and `name`, only when broken. */
export function measure(file, source) {
  const broken = {}
  const lines = countLines(source)
  if (lines > MAX_LINES) broken.lines = lines
  if (file.endsWith('.tsx')) {
    const found = componentsIn(source)
    if (found.length > 1) broken.components = found.length
    else if (found.length === 1 && found[0] !== basename(file, '.tsx')) broken.name = found[0]
  }
  return broken
}

const EXPLAIN = {
  lines: (value) => `${value} righe, il massimo è ${MAX_LINES}: va diviso`,
  components: (value) => `${value} componenti nello stesso file: uno solo per file`,
  name: (value) => `il componente è ${value}: il file deve chiamarsi ${value}.tsx`
}

/** New violations, or old ones that got worse. */
export function violations(file, source, exceptions = EXCEPTIONS) {
  const allowed = exceptions[file] ?? {}
  return Object.entries(measure(file, source))
    .filter(([rule, value]) => (rule === 'name' ? allowed.name !== value : !(value <= allowed[rule])))
    .map(([rule, value]) => `${file}: ${EXPLAIN[rule](value)}`)
}

/** Exceptions that promise more than the file needs: they must be lowered or removed. */
export function staleExceptions(sources, exceptions = EXCEPTIONS) {
  return Object.entries(exceptions).flatMap(([file, allowed]) => {
    const broken = file in sources ? measure(file, sources[file]) : {}
    return Object.entries(allowed)
      .filter(([rule, value]) => !(rule in broken) || (rule !== 'name' && broken[rule] < value))
      .map(([rule]) =>
        rule in broken
          ? `${file}: in EXCEPTIONS abbassa ${rule} a ${broken[rule]}`
          : `${file}: in EXCEPTIONS togli ${rule}, non serve più`
      )
  })
}

function walk(root, folder, found) {
  if (!existsSync(join(root, folder))) return
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const file = folder ? `${folder}/${entry.name}` : entry.name
    if (!entry.isDirectory()) {
      if (isGuarded(file)) found[file] = readFileSync(join(root, file), 'utf8')
    } else if (!SKIPPED.has(entry.name)) walk(root, file, found)
  }
}

export function sourcesOf(root) {
  const found = {}
  for (const folder of FOLDERS) walk(root, folder, found)
  // Configuration files sit in the root, next to folders that must not be read.
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.isFile() && isGuarded(entry.name)) found[entry.name] = readFileSync(join(root, entry.name), 'utf8')
  }
  return found
}

export function checkRepository(root, exceptions = EXCEPTIONS) {
  const sources = sourcesOf(root)
  return [
    ...Object.entries(sources).flatMap(([file, source]) => violations(file, source, exceptions)),
    ...staleExceptions(sources, exceptions)
  ]
}

function main() {
  const problems = checkRepository(fileURLToPath(new URL('..', import.meta.url)))
  if (problems.length) {
    console.error(`Guardrail (vedi AGENTS.md, «Grandezza dei file»):\n- ${problems.join('\n- ')}`)
    process.exit(1)
  }
  const open = Object.keys(EXCEPTIONS).length
  console.log(open ? `Guardrail a posto, con ${open} file ancora in eccezione.` : 'Guardrail a posto.')
}

// Compared after resolving links: a plain comparison could exit 0 without checking anything.
const startedDirectly = () => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}
if (startedDirectly()) main()
