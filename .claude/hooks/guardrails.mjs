// PostToolUse hook for Edit and Write, read by Claude Code and by Grok Build.
// The rules live in scripts/guardrails.mjs.
// It runs after the write: it cannot undo it, it says what must change now.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Finds the project from the file, so that a worktree is checked with its own rules.
 * @param {string} file absolute path of the file just written
 * @returns {string | null} the folder holding the guardrail script, or null
 */
function projectOf(file) {
  let folder = dirname(file)
  while (!existsSync(join(folder, 'scripts', 'guardrails.mjs'))) {
    if (dirname(folder) === folder) return null
    folder = dirname(folder)
  }
  return folder
}

/**
 * Checks the file named in the event of the tool that just wrote it.
 * @param {string} input the event as JSON: Claude Code sends `tool_input`, Grok Build `toolInput`
 * @returns {Promise<string[]>} the rules broken, empty when there is nothing to say
 */
async function check(input) {
  const event = JSON.parse(input)
  const args = event.tool_input ?? event.toolInput
  // ? Grok Build does not document the names inside `toolInput`: the likely ones are tried.
  const written = args?.file_path ?? args?.filePath ?? args?.path
  if (!written) return []
  const path = resolve(event.cwd ?? '.', written)
  if (!existsSync(path)) return []
  const root = projectOf(path)
  if (!root) return []
  // `import()` wants a URL: on Windows a plain path is read as a scheme and fails.
  const rules = await import(pathToFileURL(join(root, 'scripts', 'guardrails.mjs')).href)
  const file = rules.toPosix(relative(root, path))
  return rules.isGuarded(file) ? rules.violations(file, readFileSync(path, 'utf8')) : []
}

let input = ''
process.stdin.on('data', (chunk) => (input += chunk))
process.stdin.on('end', async () => {
  try {
    const problems = await check(input)
    if (problems.length) {
      console.error(`Guardrail (vedi AGENTS.md, «Grandezza dei file»):\n- ${problems.join('\n- ')}`)
      process.exitCode = 2
    }
  } catch (error) {
    // A broken hook must not stop the work: `npm run controlla` still checks everything.
    console.log(`Guardrail hook non riuscito: ${error.message}`)
  }
})
