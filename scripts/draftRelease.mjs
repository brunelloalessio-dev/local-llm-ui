// Prepares the draft release with the Mac installer built here, before the tag is pushed.
// GitHub often finds no free Mac runner: the «Installer» workflow then adds the Windows file to
// this draft and the local dmg is the one published. When its Mac job works, its dmg replaces this.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

/**
 * Runs a command and returns what it printed.
 *
 * @param {string} command the program
 * @param {string[]} args its arguments
 * @returns {string} the output, trimmed
 */
const read = (command, args) => execFileSync(command, args, { encoding: 'utf8' }).trim()

/**
 * Stops with a message when something is not ready.
 *
 * @param {string} message what is wrong
 * @returns {never}
 */
function stop(message) {
  console.error(message)
  process.exit(1)
}

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const tag = `v${version}`
const dmg = `release/Fioca-${version}-arm64.dmg`

if (process.platform !== 'darwin') stop('The dmg can only be built on a Mac.')
if (read('git', ['status', '--porcelain'])) stop('Commit first: the dmg must match a commit.')
const commit = read('git', ['rev-parse', 'HEAD'])
// The draft points at this commit, so GitHub must already have it.
if (!read('git', ['branch', '--remotes', '--contains', commit])) stop('Push first: GitHub does not have this commit.')
if (read('git', ['ls-remote', '--tags', 'origin', tag])) stop(`${tag} is already on GitHub.`)

execFileSync('npm', ['run', 'dist'], { stdio: 'inherit' })
if (!existsSync(dmg)) stop(`${dmg} was not built.`)
execFileSync(
  'gh',
  ['release', 'create', tag, dmg, '--draft', '--target', commit, '--title', `Fioca ${version}`, '--notes', 'Draft'],
  { stdio: 'inherit' }
)
console.log(`Draft ${tag} ready. Now: git tag ${tag} && git push origin ${tag}`)
