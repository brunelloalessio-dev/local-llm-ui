// The errors of a file the model has just changed, found without the model having to ask: the command is the
// repository's own `tsc` (TypeScript, and JavaScript when its config checks it), its own `eslint` (JavaScript
// otherwise, when the repository uses it), or a syntax check (Python, with `mypy` if the repository uses it).
// ! Only what the repository already has in `node_modules`: nothing is installed in someone's repository.
import { existsSync, readFileSync } from 'fs'
import { join } from 'path'

/** What the repository can say about a changed file: the command to run and the file it is about. */
export type Diagnostic = { command: string; file: string }

/** Names that are safe inside the quotes of a command: anything else is not checked. */
const SAFE_PATH = /^[\w@+./-]+$/

/** The files `tsc` checks. */
const TYPESCRIPT = /\.(?:[cm]?ts|tsx)$/
/** The JavaScript files: `tsc` checks them only when the config says so, `eslint` otherwise. */
const JAVASCRIPT = /\.(?:[cm]?js|jsx)$/
/** The names an `eslint` config can have at the root of a repository. */
const ESLINT_CONFIGS = [
  'eslint.config.js',
  'eslint.config.mjs',
  'eslint.config.cjs',
  'eslint.config.ts',
  '.eslintrc',
  '.eslintrc.js',
  '.eslintrc.cjs',
  '.eslintrc.json',
  '.eslintrc.yml',
  '.eslintrc.yaml'
]

/** What Fioca reads of a `tsconfig` or `jsconfig`. */
type Config = { include?: string[]; files?: string[]; exclude?: string[]; refs: string[]; checksJs: boolean }

/**
 * Reads a `tsconfig` that may hold comments and trailing commas.
 *
 * @param path - the file
 * @returns its content, or null if it cannot be read
 */
function readConfig(path: string): Config | null {
  try {
    const text = readFileSync(path, 'utf8')
    const clean = text
      .replace(/"(?:[^"\\]|\\.)*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (match) => (match.startsWith('"') ? match : ''))
      .replace(/,(\s*[}\]])/g, '$1')
    const json = JSON.parse(clean) as {
      include?: string[]
      files?: string[]
      exclude?: string[]
      references?: { path?: string }[]
      compilerOptions?: { checkJs?: boolean; allowJs?: boolean }
    }
    const refs = (json.references ?? []).flatMap((ref) => (typeof ref.path === 'string' ? [ref.path] : []))
    // A `jsconfig` is about JavaScript by its nature; a `tsconfig` only when it says so.
    const options = json.compilerOptions ?? {}
    const checksJs = path.endsWith('jsconfig.json') || options.checkJs === true || options.allowJs === true
    return { include: json.include, files: json.files, exclude: json.exclude, refs, checksJs }
  } catch {
    return null
  }
}

/**
 * Whether a glob of a `tsconfig` covers a file. Only the fixed start of the glob is compared: it is enough to
 * tell `src/main/**` from `src/renderer/**`, and a wrong yes costs one extra look at the errors.
 *
 * @param glob - an entry of `include`
 * @param file - the path from the root of the repository
 * @returns true when the file is inside it
 */
function covers(glob: string, file: string): boolean {
  const fixed = glob.replace(/^\.\//, '').split(/[*?]/)[0]
  const folder = fixed.endsWith('/') || fixed === '' ? fixed : `${fixed}/`
  return file === fixed || file.startsWith(folder) || fixed === ''
}

/**
 * The config that holds a file: the root `tsconfig`, or one it points to, or, for JavaScript, a `jsconfig`.
 * For a JavaScript file only a config that checks JavaScript counts.
 *
 * @param repo - the repository
 * @param file - the path from its root
 * @param javascript - the file is JavaScript
 * @returns the name of the config, or null when none covers the file
 */
function configFor(repo: string, file: string, javascript = false): string | null {
  const root = readConfig(join(repo, 'tsconfig.json'))
  const candidates = [
    'tsconfig.json',
    ...(root?.refs ?? []).map((ref) => ref.replace(/^\.\//, '')),
    ...(javascript ? ['jsconfig.json'] : [])
  ]
  for (const name of candidates) {
    const path = name.endsWith('.json') ? name : join(name, 'tsconfig.json')
    const config = readConfig(join(repo, path))
    if (!config || (javascript && !config.checksJs)) continue
    const globs = [...(config.include ?? (config.files ? [] : ['**/*'])), ...(config.files ?? [])]
    const excluded = (config.exclude ?? ['node_modules']).some((glob) => covers(glob, file))
    if (!excluded && globs.some((glob) => covers(glob, file))) return path
  }
  return null
}

/**
 * Whether the repository uses `eslint`: a config of its own, at the root or in `package.json`.
 *
 * @param repo - the repository
 * @returns true when there is one
 */
function usesEslint(repo: string): boolean {
  if (ESLINT_CONFIGS.some((name) => existsSync(join(repo, name)))) return true
  try {
    return /"eslintConfig"\s*:/.test(readFileSync(join(repo, 'package.json'), 'utf8'))
  } catch {
    return false
  }
}

/**
 * A program of the repository's own `node_modules/.bin`, if it is there.
 *
 * @param repo - the repository
 * @param name - `tsc` or `eslint`
 * @returns its path from the root, or null
 */
function ownTool(repo: string, name: string): string | null {
  const path = join('node_modules', '.bin', process.platform === 'win32' ? `${name}.cmd` : name)
  return existsSync(join(repo, path)) ? path : null
}

/**
 * Whether the repository uses `mypy`: a config of its own.
 *
 * @param repo - the repository
 * @returns true when there is one
 */
function usesMypy(repo: string): boolean {
  if (existsSync(join(repo, 'mypy.ini'))) return true
  for (const name of ['pyproject.toml', 'setup.cfg']) {
    try {
      if (/\[(?:tool\.)?mypy\]/.test(readFileSync(join(repo, name), 'utf8'))) return true
    } catch {
      /* no such file */
    }
  }
  return false
}

/**
 * The command that shows the errors of a changed file, if the repository can give them.
 *
 * @param repo - the repository (full path)
 * @param file - the changed file, from the root of the repository
 * @param python - the Python to use for `.py` files
 * @returns the command and the file it concerns, or null when there is nothing to run
 * @example diagnosticFor('/work/app', 'src/a.ts', 'python3') // { command: 'node_modules/.bin/tsc --noEmit …', file: 'src/a.ts' }
 */
export function diagnosticFor(repo: string, file: string, python: string): Diagnostic | null {
  const path = file.replace(/\\/g, '/')
  if (!SAFE_PATH.test(path)) return null
  const javascript = JAVASCRIPT.test(path)
  if (TYPESCRIPT.test(path) || javascript) {
    const tsc = ownTool(repo, 'tsc')
    const config = tsc ? configFor(repo, path, javascript) : null
    // ! --incremental false: no .tsbuildinfo is written into the repository by a check the user did not ask for.
    if (tsc && config) return { command: `${tsc} --noEmit --pretty false --incremental false -p ${config}`, file: path }
    const eslint = javascript && usesEslint(repo) ? ownTool(repo, 'eslint') : null
    // ! `stylish`, the one formatter every eslint since 7 still has (9 dropped `unix` and `compact`):
    // ! the full path on a line, then one indented `line:column  error  message` per problem.
    return eslint ? { command: `${eslint} --no-color --format stylish ${path}`, file: path } : null
  }
  if (path.endsWith('.py') && /^[\w@+./\\: -]+$/.test(python)) {
    if (usesMypy(repo))
      return { command: `"${python}" -m mypy --no-error-summary --show-column-numbers ${path}`, file: path }
    const parse = 'import ast,sys;ast.parse(open(sys.argv[1],encoding=\\"utf-8\\").read(),sys.argv[1])'
    return { command: `"${python}" -c "${parse}" ${path}`, file: path }
  }
  return null
}

/**
 * Keeps what the model needs from the output of a check: the errors in the file it changed, and how many
 * there are in other files (a changed signature breaks its callers).
 *
 * @param output - what the command wrote
 * @param file - the changed file
 * @returns the text for the model
 * @example onlyFile('a.ts(1,1): error TS1: x\nb.ts(2,2): error TS2: y', 'a.ts') // 'a.ts(1,1): error TS1: x\n1 error in other files…'
 */
export function onlyFile(output: string, file: string): string {
  const lines = output.split('\n')
  const mine: string[] = []
  let others = 0
  let inMine = false
  for (const line of lines) {
    // eslint's `stylish` names a file on a line of its own and lists its problems indented under it.
    const heading = /^(\S.*\.[cm]?[jt]sx?)$/.exec(line.trimEnd())
    if (heading) {
      const name = heading[1].replace(/\\/g, '/')
      inMine = name === file || name.endsWith(`/${file}`)
      if (inMine) mine.push(line)
      continue
    }
    const start = /^(\S[^\s:(]*)(?:\(\d+,\d+\)|:\d+)/.exec(line)
    if (start) {
      // `eslint` writes the full path, `tsc` the one from the root.
      const name = start[1].replace(/\\/g, '/')
      inMine = name === file || name.endsWith(`/${file}`)
      if (inMine) mine.push(line)
      else others += 1
    } else if (inMine && /^\s/.test(line)) mine.push(line)
    else if (/^\s+\d+:\d+\s/.test(line)) others += 1
    else if (!/^\s/.test(line)) inMine = false
  }
  const rest = others
    ? `\n${others} errori in altri file: se hai cambiato una firma, controllali con il comando del progetto.`
    : ''
  if (mine.length) return `${mine.join('\n')}${rest}`
  // A syntax check writes a traceback and no `file:line` start: it is shown as it is.
  const unparsed = lines.some((line) => /Error|error/.test(line)) && !others
  return unparsed ? output.trim() : `Nessun errore in ${file}.${rest}`
}
