// `npm run stato`: the first look of every chat in one go — the last release, the last runs on GitHub and
// the summary of `npm audit`. Needs `gh` signed in; each part says by itself if it could not be read.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

/**
 * Runs a command and gives back its output, or null when it fails.
 *
 * @param {string} command The program.
 * @param {string[]} args Its arguments.
 * @returns {string | null} Standard output; `npm audit` exits with 1 when it finds something, so its output is kept.
 */
function run(command, args) {
  try {
    return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch (error) {
    return typeof error?.stdout === 'string' && error.stdout ? error.stdout : null
  }
}

/**
 * One line about the last release.
 *
 * @param {string | null} json Output of `gh release view --json tagName,publishedAt,isDraft`.
 * @returns {string} The line to print.
 * @example releaseLine('{"tagName":"v1.0.0","publishedAt":"2026-12-17T07:04:24Z","isDraft":false}') // 'Ultima release: v1.0.0, 2026-12-17'
 */
export function releaseLine(json) {
  try {
    const { tagName, publishedAt, isDraft } = JSON.parse(json ?? '')
    return `Ultima release: ${tagName}, ${String(publishedAt).slice(0, 10)}${isDraft ? ' (bozza)' : ''}`
  } catch {
    return 'Ultima release: non letta (gh non risponde o non è collegato)'
  }
}

/**
 * The last runs of the checks on GitHub, a line for each.
 *
 * @param {string | null} json Output of `gh run list --limit 6 --json status,conclusion,name,headBranch,createdAt`.
 * @returns {string[]} The lines to print, with a count of the failures first.
 */
export function runLines(json) {
  try {
    const runs = JSON.parse(json ?? '')
    if (!Array.isArray(runs)) throw new Error('no list')
    const failed = runs.filter((item) => item.conclusion === 'failure').length
    return [
      `Ultimi ${runs.length} giri su GitHub: ${failed ? `${failed} falliti` : 'nessuno fallito'}`,
      ...runs.map(
        (item) =>
          `  ${item.conclusion || item.status}  ${item.name}  ${item.headBranch}  ${String(item.createdAt).slice(0, 16).replace('T', ' ')}`
      )
    ]
  } catch {
    return ['Ultimi giri su GitHub: non letti (gh non risponde o non è collegato)']
  }
}

/**
 * The summary of `npm audit`.
 *
 * @param {string | null} json Output of `npm audit --json`.
 * @returns {string} The line to print.
 * @example auditLine('{"metadata":{"vulnerabilities":{"moderate":12,"total":12}}}') // 'npm audit: 12 moderate'
 */
export function auditLine(json) {
  try {
    const found = JSON.parse(json ?? '').metadata.vulnerabilities
    const parts = ['critical', 'high', 'moderate', 'low']
      .filter((level) => found[level])
      .map((level) => `${found[level]} ${level}`)
    return `npm audit: ${parts.length ? parts.join(', ') : 'niente'}`
  } catch {
    return 'npm audit: non letto (niente rete?)'
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(releaseLine(run('gh', ['release', 'view', '--json', 'tagName,publishedAt,isDraft'])))
  console.log(
    runLines(run('gh', ['run', 'list', '--limit', '6', '--json', 'status,conclusion,name,headBranch,createdAt'])).join(
      '\n'
    )
  )
  console.log(auditLine(run('npm', ['audit', '--json'])))
}
