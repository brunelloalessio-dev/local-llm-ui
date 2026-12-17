// The only implementation of the file rules in AGENTS.md. `npm run controlla` runs it on the whole
// repository, and the Claude Code hook runs it on the file just written.
// Idea taken from Truck Track, same author.
import { designBreaks } from './designRules.mjs'
import { habitWarnings } from './habitRules.mjs'
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Most lines of code a file can have, comment lines excluded. */
export const MAX_LINES = 450
/** Most props a component can receive. */
export const MAX_PROPS = 3
/** Most `useState` calls a file may have. */
const MAX_STATES = 8
/** Most parameters a hook may receive. */
const MAX_HOOK_PARAMS = 8
/** Code lines above which a function should be split: a warning, not an error. */
export const MAX_FUNCTION_LINES = 80

const FOLDERS = ['src', 'test', 'e2e', 'scripts', 'python', '.claude/hooks']
const CODE = /\.(tsx?|[cm]?js|css|html|py|swift)$/
const SKIPPED = new Set(['node_modules', '__pycache__'])

// Files that broke a rule when the rules arrived: none is left. Do not add entries:
// test/guardrails.test.mjs refuses them. Split the file or the component instead.
export const EXCEPTIONS = {}

/**
 * A path with forward slashes, so that Windows paths compare like the others.
 *
 * @param {string} path Path with either kind of slash.
 * @returns {string} The same path with `/`.
 */
export const toPosix = (path) => path.replaceAll('\\', '/')

/**
 * Whether the rules apply to a file: code, inside the guarded folders or in the root.
 *
 * @param {string} file Path from the root of the repository.
 * @returns {boolean}
 * @example isGuarded('src/main/chat.ts') // true
 */
export const isGuarded = (file) => {
  const parts = toPosix(file).split('/')
  if (parts.some((part) => SKIPPED.has(part)) || !CODE.test(file)) return false
  return parts.length === 1 || FOLDERS.some((folder) => toPosix(file).startsWith(`${folder}/`))
}

/**
 * Drops the lines that hold only a comment, so that explaining the code never makes a file «too long».
 *
 * ! A block comment is recognised only when it opens at the start of a line: a `/*` inside a string,
 * such as `'image/*'`, must not hide the code after it. A line with code and a comment is code.
 *
 * @param {string} source Text of the file.
 * @param {string} file Its name: the extension says which comments the language has.
 * @returns {string[]} The lines that count, blank ones included.
 * @example codeLines('// why\nconst a = 1\n', 'a.ts') // ['const a = 1']
 */
export function codeLines(source, file) {
  const lines = source.split('\n')
  if (lines.at(-1) === '') lines.pop()
  const python = file.endsWith('.py')
  const opening = python ? /^("""|''')/ : file.endsWith('.html') ? /^(<!--)/ : /^\{?(\/\*)/
  const single = python ? /^#(?!!)/ : /\.(css|html)$/.test(file) ? null : /^\/\//
  const closing = { '/*': '*/', '<!--': '-->', '"""': '"""', "'''": "'''" }
  const kept = []
  let end = '' // what closes the comment we are inside
  let text = '' // what closes a Python string opened after some code: its lines are code
  for (const line of lines) {
    let rest = line.trim()
    if (text) {
      kept.push(line)
      if (rest.includes(text)) text = ''
      continue
    }
    if (!end) {
      const opened = rest.match(opening)
      if (!opened) {
        if (single?.test(rest)) continue
        kept.push(line)
        const quotes = python && ['"""', "'''"].find((mark) => rest.split(mark).length % 2 === 0)
        if (quotes) text = quotes
        continue
      }
      end = closing[opened[1]]
      rest = rest.slice(opened[0].length)
    }
    const at = rest.indexOf(end)
    if (at < 0) continue
    // Something after the closing mark (other than the brace of a JSX comment) is code.
    const after = rest
      .slice(at + end.length)
      .replace(/^\}/, '')
      .trim()
    end = ''
    if (after && !single?.test(after)) kept.push(line)
  }
  return kept
}

// Only declarations at the start of a line. A lowercase letter is required, so that constants
// such as `URL_RE` are not taken for components. Components declared inside another one are
// not seen: that stays a job for whoever reviews.
const DECLARATIONS = [
  /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|class)\s+([A-Z]\w*)/gm,
  /^(?:export\s+)?const\s+([A-Z]\w*)\s*(?::[^=\n]+)?=\s*(?:memo\b|forwardRef\b|lazy\b|function\b|(?:async\s+)?(?:\(|\w+\s*=>))/gm,
  /^export\s+default\s+(?:memo|forwardRef)\(\s*(?:function\s+)?([A-Z]\w*)/gm
]

/**
 * The components declared in a source, each name once.
 *
 * @param {string} source Text of a `.tsx` file, better without comments.
 * @returns {string[]} Their names.
 */
export const componentsIn = (source) => [
  ...new Set(
    DECLARATIONS.flatMap((pattern) => [...source.matchAll(pattern)].map((match) => match[1])).filter((name) =>
      /[a-z]/.test(name)
    )
  )
]

// A component that unpacks its props where it declares them: plain, generic, arrow, typed, or wrapped
// in `memo` or `forwardRef`.
const UNPACKED =
  /^(?:export\s+)?(?:default\s+)?(?:const\s+[A-Z]\w*\s*(?::[^=\n]+)?=\s*)?(?:(?:memo|forwardRef)\(\s*)?(?:async\s+)?(?:function\b\s*(?:[A-Z]\w*)?\s*)?(?:<[^>\n]*>)?\(\s*\{/gm

/**
 * How many props the components of a source receive: the names between the braces of their first argument.
 *
 * ? Not counted: a component that takes `props` whole, what a nested pattern unpacks, and what ends up
 * in `...rest` (one prop). Nobody does it to get around the rule: that stays a job for whoever reviews.
 *
 * @param {string} source Text of a `.tsx` file, better without comment lines.
 * @returns {number} The most received by one component; 0 if none.
 * @example propsIn('function Flag({ a, b = [1, 2] }: Props) {}') // 2
 */
export function propsIn(source) {
  let most = 0
  for (const match of source.matchAll(UNPACKED))
    most = Math.max(most, countEntries(source, match.index + match[0].length - 1))
  return most
}

/**
 * How many entries sit at the top level of the bracket that opens at `from`, whatever each one holds.
 *
 * @param {string} source Text, better without comment lines.
 * @param {number} from Index of the opening `{`, `[` or `(`.
 * @returns {number} The entries between it and its closing bracket.
 */
function countEntries(source, from) {
  let depth = 0
  let quote = ''
  let count = 0
  let pending = false // a name seen since the last comma
  for (let i = from; i < source.length; i += 1) {
    const char = source[i]
    if (quote) {
      if (char === '\\') i += 1
      else if (char === quote) quote = ''
      continue
    }
    if (char === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2)
      if (end < 0) break
      i = end + 1
      continue
    }
    if (char === '/' && source[i + 1] === '/') {
      i = source.indexOf('\n', i)
      if (i < 0) break
      continue
    }
    if (`'"\``.includes(char)) quote = char
    else if ('{[('.includes(char)) depth += 1
    else if ('}])'.includes(char)) depth -= 1
    if (depth === 0) break
    if (depth === 1 && char === ',') {
      if (pending) count += 1
      pending = false
    } else if (i > from && /\S/.test(char)) pending = true
  }
  return count + (pending ? 1 : 0)
}

// A hook declared at the start of a line, as a function or as an arrow; the match ends on its `(`.
const HOOK =
  /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s+|const\s+)use[A-Z]\w*\s*(?:<[^>\n]*>)?(?:=\s*(?:async\s*)?)?\(/gm

/**
 * How many parameters the hooks of a source receive. A hook that unpacks one object counts the
 * names in it, as for the props of a component.
 *
 * @param {string} source Text of the file, better without comment lines.
 * @returns {number} The most received by one hook; 0 if none.
 * @example hookParamsIn('function useFlag(a, b, c) {}') // 3
 */
export function hookParamsIn(source) {
  let most = 0
  for (const match of source.matchAll(HOOK)) {
    const open = match.index + match[0].length - 1
    const braced = /^\(\s*\{/.test(source.slice(open, open + 40))
    most = Math.max(most, countEntries(source, braced ? source.indexOf('{', open) : open))
  }
  return most
}

// A function body opens at the `{` after `function name(...)` or after `=>`.
const BODY = /\bfunction\b[^({]*\([^)]*\)[^{;=]*\{|=>\s*\{/g

/**
 * The functions longer than `MAX_FUNCTION_LINES` code lines. Nested ones are measured on their own,
 * so an outer function counts the lines of the inner ones too.
 *
 * ? Strings are skipped but a regular expression holding a quote or a brace can fool it: it is
 * only a warning.
 *
 * @param {string} source Text of the file, better without comment lines.
 * @returns {{line: number, lines: number}[]} Where each one starts, and how long it is.
 */
export function longFunctions(source) {
  const found = []
  for (const match of source.matchAll(BODY)) {
    const open = match.index + match[0].length - 1
    let depth = 0
    let quote = ''
    let end = -1
    for (let i = open; i < source.length; i += 1) {
      const char = source[i]
      if (quote) {
        if (char === '\\') i += 1
        else if (char === quote) quote = ''
        continue
      }
      if (`'"\``.includes(char)) quote = char
      else if (char === '{') depth += 1
      else if (char === '}' && --depth === 0) {
        end = i
        break
      }
    }
    if (end < 0) continue
    const lines = source
      .slice(open + 1, end)
      .split('\n')
      .filter((line) => line.trim()).length
    if (lines > MAX_FUNCTION_LINES) found.push({ line: source.slice(0, open).split('\n').length, lines })
  }
  return found
}

/**
 * Warnings that do not fail the check: the long functions of one file.
 *
 * @param {string} file Path from the root of the repository, with forward slashes.
 * @param {string} source Text of the file.
 * @returns {string[]} One sentence in Italian for each function to split.
 */
export function warnings(file, source) {
  if (!file.startsWith('src/') || !/\.(tsx?|mjs)$/.test(file)) return []
  const long = longFunctions(codeLines(source, file).join('\n')).map(
    (item) =>
      `${file}: una funzione di ${item.lines} righe (circa riga ${item.line}), sopra le ${MAX_FUNCTION_LINES}: va divisa`
  )
  return [...long, ...looseValues(file, source), ...habitWarnings(file, codeLines(source, file))]
}

// Values that have a token (see .claude/skills/grafica/SKILL.md): written by hand they drift apart.
const LOOSE_VALUES = [
  [
    /\b(?:bg|text|border|ring)-\[#[0-9a-fA-F]{3,8}\]/,
    'un colore scritto a mano: serve un token (surface, raised, overlay, cream, accent)'
  ],
  [
    /\bbg-neutral-\d+/,
    'un grigio di Tailwind al posto di un livello di sfondo: usa bg-surface, bg-raised o bg-overlay'
  ],
  [/\btext-\[\d+(?:\.\d+)?px\]/, 'una misura del testo scritta a mano: usa text-micro, text-xs, code, sm, ui o base'],
  [
    /(?<!disabled:)(?<![\w-])border-white\/(?!(?:10|20)\b)\d+/,
    'un bordo fuori scala: usa border-white/10 o border-white/20'
  ]
]

/**
 * Looks for visual values that should come from the design tokens. Only components are checked.
 *
 * @param {string} file Path from the root of the repository, with forward slashes.
 * @param {string} source Text of the file.
 * @returns {string[]} One sentence in Italian for each kind of loose value found, with how many times.
 */
export function looseValues(file, source) {
  if (!file.startsWith('src/renderer/src/components/') || !file.endsWith('.tsx')) return []
  return LOOSE_VALUES.flatMap(([pattern, advice]) => {
    const found = codeLines(source, file).filter((line) => pattern.test(line)).length
    return found ? [`${file}: ${advice} (${found} righe)`] : []
  })
}

/**
 * What a file does against the rules.
 *
 * @param {string} file Path from the root of the repository, with forward slashes.
 * @param {string} source Text of the file.
 * @returns {{lines?: number, components?: number, name?: string, props?: number, states?: number, hookParams?: number}} Only the broken rules; `{}` if none.
 */
export function measure(file, source) {
  const broken = {}
  const code = codeLines(source, file)
  const lines = code.length
  if (lines > MAX_LINES) broken.lines = lines
  // Many useState in one file: the state belongs in a hook with a reducer, or in slices by topic.
  const states = code.filter((line) => /\buseState\b[<(]/.test(line)).length
  if (file.startsWith('src/') && states > MAX_STATES) broken.states = states
  if (file.startsWith('src/') && /\.tsx?$/.test(file)) {
    const params = hookParamsIn(code.join('\n'))
    if (params > MAX_HOOK_PARAMS) broken.hookParams = params
  }
  if (file.endsWith('.tsx')) {
    // Comments are left out: an example in one is not a component.
    const found = componentsIn(code.join('\n'))
    if (found.length > 1) broken.components = found.length
    else if (found.length === 1 && found[0] !== basename(file, '.tsx')) broken.name = found[0]
    const props = propsIn(code.join('\n'))
    if (props > MAX_PROPS) broken.props = props
  }
  return broken
}

const EXPLAIN = {
  hookParams: (value) =>
    `un hook riceve ${value} parametri, il massimo è ${MAX_HOOK_PARAMS}: si passa la fetta intera o si divide`,
  states: (value) =>
    `${value} useState nello stesso file, il massimo è ${MAX_STATES}: un hook con reducer o stato a fette`,
  lines: (value) => `${value} righe senza i commenti, il massimo è ${MAX_LINES}: va diviso`,
  components: (value) => `${value} componenti nello stesso file: uno solo per file`,
  name: (value) => `il componente è ${value}: il file deve chiamarsi ${value}.tsx`,
  props: (value) => `un componente riceve ${value} proprietà, il massimo è ${MAX_PROPS}: hook, contesti o si divide`
}

/**
 * New violations, or old ones that got worse.
 *
 * @param {string} file Path from the root of the repository, with forward slashes.
 * @param {string} source Text of the file.
 * @param {object} [exceptions] What each file is still allowed to break.
 * @returns {string[]} One sentence in Italian for each problem.
 */
export function violations(file, source, exceptions = EXCEPTIONS) {
  const allowed = exceptions[file] ?? {}
  const size = Object.entries(measure(file, source))
    .filter(([rule, value]) => (rule === 'name' ? allowed.name !== value : !(value <= allowed[rule])))
    .map(([rule, value]) => `${file}: ${EXPLAIN[rule](value)}`)
  return [...size, ...designBreaks(file, codeLines(source, file))]
}

/**
 * Exceptions that promise more than the file needs: they must be lowered or removed.
 *
 * @param {Record<string, string>} sources Text of every guarded file, by path.
 * @param {object} [exceptions] What each file is still allowed to break.
 * @returns {string[]} One sentence in Italian for each exception to fix.
 */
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

/**
 * Reads every guarded file under a folder, subfolders included.
 *
 * @param {string} root Root of the repository.
 * @param {string} folder Folder to read, from the root.
 * @param {Record<string, string>} found Filled with the text of each file, by path.
 */
function walk(root, folder, found) {
  if (!existsSync(join(root, folder))) return
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const file = folder ? `${folder}/${entry.name}` : entry.name
    if (!entry.isDirectory()) {
      if (isGuarded(file)) found[file] = readFileSync(join(root, file), 'utf8')
    } else if (!SKIPPED.has(entry.name)) walk(root, file, found)
  }
}

/**
 * Everything the rules look at.
 *
 * @param {string} root Root of the repository.
 * @returns {Record<string, string>} Text of every guarded file, by path.
 */
export function sourcesOf(root) {
  const found = {}
  for (const folder of FOLDERS) walk(root, folder, found)
  // Configuration files sit in the root, next to folders that must not be read.
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.isFile() && isGuarded(entry.name)) found[entry.name] = readFileSync(join(root, entry.name), 'utf8')
  }
  return found
}

/**
 * Checks the whole repository.
 *
 * @param {string} root Root of the repository.
 * @param {object} [exceptions] What each file is still allowed to break.
 * @returns {string[]} One sentence in Italian for each problem; empty if all is well.
 */
export function checkRepository(root, exceptions = EXCEPTIONS) {
  const sources = sourcesOf(root)
  return [
    ...Object.entries(sources).flatMap(([file, source]) => violations(file, source, exceptions)),
    ...staleExceptions(sources, exceptions)
  ]
}

/** Run from the command line: prints the problems and exits with 1 if there are any. */
function main() {
  const problems = checkRepository(fileURLToPath(new URL('..', import.meta.url)))
  if (problems.length) {
    console.error(
      `Guardrail (vedi AGENTS.md, «Grandezza dei file» e «Proprietà dei componenti»):\n- ${problems.join('\n- ')}`
    )
    process.exit(1)
  }
  const sources = sourcesOf(fileURLToPath(new URL('..', import.meta.url)))
  const advice = Object.entries(sources).flatMap(([file, source]) => warnings(file, source))
  if (advice.length) console.warn(`Avvisi (non bloccano):\n- ${advice.join('\n- ')}`)
  const open = Object.keys(EXCEPTIONS).length
  console.log(open ? `Guardrail a posto, con ${open} file ancora in eccezione.` : 'Guardrail a posto.')
}

/**
 * Whether this file was started with `node`, and not imported by the hook or by a test.
 *
 * ! Paths are compared after resolving links: a plain comparison could exit 0 without checking anything.
 *
 * @returns {boolean}
 */
const startedDirectly = () => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}
if (startedDirectly()) main()
