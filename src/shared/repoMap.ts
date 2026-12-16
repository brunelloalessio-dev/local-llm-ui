// The repository map of the Coding mode: the lines that declare functions, classes and exports in
// TypeScript, JavaScript and Python files, ranked by how much the rest of the repository uses them and
// cut to a fixed size. Read with regular expressions: no parser, nothing installed.
// ! It goes to the model only as the answer of `mappa_repo`, never in the system prompt: it changes with the files.

/** One declaration found in a file. */
export type RepoSymbol = {
  /** The file, relative to the repository, with `/`. */
  file: string
  name: string
  /** Its line, from 1: the map keeps the file's order. */
  line: number
  /** The declaring line, trimmed and cut. */
  signature: string
  /** A method inside a class: it counts half when ranking. */
  member: boolean
  /** Other files can use it: exported in TypeScript and JavaScript, not `_private` in Python. */
  exported: boolean
}

/** A declaration with the number of other files that name it. */
export type RankedSymbol = RepoSymbol & { refs: number }

/** Characters of a line the patterns look at. */
const LINE_MAX = 500
/** Longest signature kept, in characters. */
const SIGNATURE_MAX = 160
/** Shorter names are too common to count as a use of that declaration. */
const NAME_MIN = 3

const SCRIPT = /\.(?:[cm]?[jt]sx?)$/i
const PYTHON = /\.py$/i
/** Words that look like a method call at the start of a line but are statements. */
const KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'function', 'with', 'elif', 'else'])

const SCRIPT_TOP: { pattern: RegExp; name: number }[] = [
  { pattern: /^(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/, name: 1 },
  { pattern: /^(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/, name: 1 },
  { pattern: /^export\s+(?:declare\s+)?(?:interface|type|enum|const\s+enum)\s+([A-Za-z_$][\w$]*)/, name: 1 },
  { pattern: /^export\s+(?:declare\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)/, name: 1 },
  { pattern: /^(?:module\.)?exports\.([A-Za-z_$][\w$]*)\s*=/, name: 1 }
]
const SCRIPT_MEMBER =
  /^(?:(?:public|private|protected|static|async|readonly|override|get|set|abstract)\s+)*(#?[A-Za-z_$][\w$]*)\s*(?:<[^>]*>)?\s*\(/
const PYTHON_TOP = /^(?:async\s+)?def\s+([A-Za-z_]\w*)|^class\s+([A-Za-z_]\w*)/
const PYTHON_MEMBER = /^(?:async\s+)?def\s+([A-Za-z_]\w*)/

/**
 * The declaring line as the map shows it: trimmed, without the opening brace, cut.
 *
 * @param line - the line of the file
 * @returns the signature
 */
function signatureOf(line: string): string {
  const text = line
    .trim()
    .replace(/\s*\{\s*(?:\}\s*)?;?$/, '')
    .replace(/\s*:\s*$/, ':')
  return text.length > SIGNATURE_MAX ? `${text.slice(0, SIGNATURE_MAX - 1)}…` : text
}

/**
 * The declarations of one file: top-level functions, classes, exported types and constants, and the
 * methods of a class. Files that are neither TypeScript, JavaScript nor Python give nothing.
 *
 * @param file - its path, relative to the repository
 * @param text - its content
 * @returns the declarations, in the file's order
 * @example symbolsOf('a.py', 'def run(x):\n  pass') // [{ name: 'run', signature: 'def run(x):', … }]
 */
export function symbolsOf(file: string, text: string): RepoSymbol[] {
  const script = SCRIPT.test(file)
  if (!script && !PYTHON.test(file)) return []
  const found: RepoSymbol[] = []
  // Inside a class, its members are the lines at the indent of its first line; deeper lines are bodies.
  let inClass = false
  let classExported = false
  let indent: string | null = null
  // * A line is cut before the patterns: a very long one (generated code) cannot slow them down.
  for (const [index, whole] of text.split('\n').entries()) {
    const line = whole.slice(0, LINE_MAX)
    const add = (name: string, member: boolean, exported: boolean) =>
      found.push({ file, name, line: index + 1, signature: signatureOf(line), member, exported })
    if (script ? line.startsWith('}') : /^\S/.test(line)) inClass = false
    const top = script ? SCRIPT_TOP.map(({ pattern, name }) => pattern.exec(line)?.[name]).find(Boolean) : undefined
    const python = script ? null : PYTHON_TOP.exec(line)
    if (top || python) {
      const name = (top ?? python?.[1] ?? python?.[2]) as string
      classExported = script ? /^(?:export|module\.exports|exports)\b/.test(line) : !name.startsWith('_')
      add(name, false, classExported)
      inClass = script ? /\bclass\s/.test(line) && !/\}\s*$/.test(line) : Boolean(python?.[2])
      indent = null
      continue
    }
    if (!inClass || !line.trim()) continue
    indent ??= /^\s*/.exec(line)?.[0] ?? ''
    if (!indent || !line.startsWith(indent) || /\s/.test(line[indent.length] ?? '')) continue
    const rest = line.slice(indent.length)
    const member = (script ? SCRIPT_MEMBER : PYTHON_MEMBER).exec(rest)?.[1]
    if (!member || KEYWORDS.has(member)) continue
    if (script || !member.startsWith('_') || member === '__init__') add(member, true, classExported)
  }
  return found
}

/** The mark of an imported module among a file's names: `@` cannot start an identifier. */
const IMPORTED = '@'

/**
 * The module a path stands for in an import: its last part without the extension, or the folder's for
 * an `index` or `__init__` file.
 *
 * @param path - a file path or an import path, with `/`
 * @returns that name
 * @example moduleName('src/coding/index.ts') // 'coding'
 */
export function moduleName(path: string): string {
  const parts = path.split('/').filter((part) => part && part !== '.' && part !== '..')
  const stem = (parts.pop() ?? '').replace(/\.(?:[cm]?[jt]sx?|py|json)$/i, '')
  return /^(?:index|__init__)$/.test(stem) ? (parts.pop() ?? stem) : stem
}

/**
 * The names a file mentions, and the modules it imports (marked with `@`), to count where a
 * declaration is used.
 *
 * @param text - the file's content
 * @returns every identifier in it once, plus `@name` for each module imported
 */
export function identifiersOf(text: string): Set<string> {
  const names = new Set(text.match(/[A-Za-z_$][\w$]*/g) ?? [])
  for (const [, path] of text.matchAll(/(?:\bfrom|\bimport|\brequire\s*\(|\bimport\s*\()\s*['"]([^'"]+)['"]/g))
    names.add(IMPORTED + moduleName(path))
  for (const [, module, what] of text.matchAll(/^[ \t]*from[ \t]+([.\w]+)[ \t]+import[ \t]+([^\n#]+)/gm)) {
    const last = module.split('.').filter(Boolean).pop()
    if (last) names.add(IMPORTED + last)
    // `from . import search` imports the module `search` itself.
    for (const name of what.match(/\w+/g) ?? []) names.add(IMPORTED + name)
  }
  for (const [, modules] of text.matchAll(/^[ \t]*import[ \t]+([\w., \t]+)$/gm))
    for (const module of modules.split(',')) {
      const last = module.trim().split(/\s+/)[0].split('.').pop()
      if (last) names.add(IMPORTED + last)
    }
  return names
}

/**
 * Ranks the declarations by how many other files use them: a file counts when it imports the
 * declaration's module and names the declaration. What other files cannot use counts nothing; a
 * method counts half.
 *
 * @param symbols - every declaration found
 * @param names - the identifiers of each file, by path
 * @returns the declarations, most used first; ties go to what is exported, the shorter path, the file's order
 */
export function rankSymbols(symbols: RepoSymbol[], names: Map<string, Set<string>>): RankedSymbol[] {
  const score = (item: RankedSymbol) => (item.member ? item.refs / 2 : item.refs)
  return symbols
    .map((item) => {
      let refs = 0
      if (item.exported && item.name.length >= NAME_MIN) {
        const module = IMPORTED + moduleName(item.file)
        for (const [file, seen] of names) if (file !== item.file && seen.has(module) && seen.has(item.name)) refs++
      }
      return { ...item, refs }
    })
    .sort(
      (a, b) => score(b) - score(a) || a.file.length - b.file.length || a.file.localeCompare(b.file) || a.line - b.line
    )
}

/**
 * Writes the map: the most used declarations that fit in the budget, grouped by file. Files come in
 * the order of their best declaration; inside a file, the declarations keep the file's order.
 *
 * @param ranked - the declarations, most used first
 * @param budget - the characters the map may take
 * @param under - only files inside this folder (relative, with `/`); empty for all
 * @returns the map, with a first line that says how much of it is shown
 */
export function renderMap(ranked: RankedSymbol[], budget: number, under = ''): string {
  const folder = under.replace(/^\.\/?|\/+$/g, '')
  const wanted = folder ? ranked.filter((item) => item.file.startsWith(`${folder}/`)) : ranked
  if (wanted.length === 0) return 'Nessuna funzione o classe trovata (la mappa legge TypeScript, JavaScript e Python).'
  const chosen = new Map<string, RankedSymbol[]>()
  let used = 0
  for (const item of wanted) {
    const cost = item.signature.length + 3 + (chosen.has(item.file) ? 0 : item.file.length + 1)
    if (used + cost > budget) continue
    used += cost
    chosen.set(item.file, [...(chosen.get(item.file) ?? []), item])
  }
  const shown = [...chosen.values()].reduce((sum, items) => sum + items.length, 0)
  const files = new Set(wanted.map((item) => item.file)).size
  const head =
    shown === wanted.length
      ? `Mappa della repo: ${files} file, tutte le ${shown} definizioni.`
      : `Mappa della repo: ${files} file; qui le ${shown} definizioni più usate su ${wanted.length}. Per il resto usa leggi_albero, cerca_codice e leggi_file.`
  const body = [...chosen].map(
    ([file, items]) =>
      `${file}\n${items
        .sort((a, b) => a.line - b.line)
        .map((item) => `  ${item.signature}`)
        .join('\n')}`
  )
  return [head, ...body].join('\n')
}
