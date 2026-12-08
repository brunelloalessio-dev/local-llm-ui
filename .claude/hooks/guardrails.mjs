// PostToolUse hook for Edit and Write. The rules live in scripts/guardrails.mjs.
// It runs after the write: it cannot undo it, it says what must change now.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// The project is found from the file, so that a worktree is checked with its own rules.
function projectOf(file) {
  let folder = dirname(file)
  while (!existsSync(join(folder, 'scripts', 'guardrails.mjs'))) {
    if (dirname(folder) === folder) return null
    folder = dirname(folder)
  }
  return folder
}

async function check(input) {
  const path = JSON.parse(input).tool_input?.file_path
  if (!path || !existsSync(path)) return []
  const root = projectOf(resolve(path))
  if (!root) return []
  // `import()` wants a URL: on Windows a plain path is read as a scheme and fails.
  const rules = await import(pathToFileURL(join(root, 'scripts', 'guardrails.mjs')).href)
  const file = rules.toPosix(relative(root, resolve(path)))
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
