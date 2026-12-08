// Builds Fioca and replaces the copy in /Applications, then opens it again. Mac only.
// ! The chats live in Application Support and are not touched. The dmg files in release/ stay.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'darwin') {
  console.error('Questo comando è per il Mac. Su Windows: npm run dist:win, poi apri l’installer in release/.')
  process.exit(1)
}

const root = fileURLToPath(new URL('..', import.meta.url))
const outputDir = 'release/locale'
// The name of the app is in package.json. A copy with the other name (Lume before Fioca) is removed.
const appName = JSON.parse(readFileSync(`${root}package.json`, 'utf8')).build.productName
const otherPaths = ['Lume', 'Fioca'].filter((other) => other !== appName).map((other) => `/Applications/${other}.app`)
const built = `${root}${outputDir}/mac-arm64/${appName}.app`
const target = `/Applications/${appName}.app`
// The new copy waits next to the old one, so the swap is just two renames.
const incoming = `${target}.nuova`
const previous = `${target}.vecchia`
const processPattern = `^/Applications/(Lume|Fioca)\\.app/Contents/MacOS/`

/**
 * Runs a command from the root of the repository, showing its output. Throws if it fails.
 *
 * @param {string} command Program to run.
 * @param {string[]} args Its arguments.
 * @param {Record<string, string>} [env] Variables added to the current ones.
 */
function run(command, args, env = {}) {
  execFileSync(command, args, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } })
}

/**
 * Whether an installed copy, with either name, is running.
 *
 * @returns {boolean}
 */
function isRunning() {
  return spawnSync('pgrep', ['-f', processPattern]).status === 0
}

/**
 * Stops the script for a while, without async code.
 *
 * @param {number} ms Milliseconds to wait.
 */
function wait(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

run('npm', ['run', 'build:web'])
run('npx', ['--no-install', 'electron-vite', 'build'])
// Not signed: it is a copy for this computer only, and no certificate is looked for.
run(
  'npx',
  [
    '--no-install',
    'electron-builder',
    '--mac',
    'dir',
    '--arm64',
    '--publish',
    'never',
    `-c.directories.output=${outputDir}`
  ],
  { CSC_IDENTITY_AUTO_DISCOVERY: 'false' }
)
if (!existsSync(built)) throw new Error(`Manca ${built}`)

rmSync(incoming, { recursive: true, force: true })
run('ditto', [built, incoming])

// Asked to close nicely, with up to 10 seconds to do it.
if (isRunning()) {
  spawnSync('pkill', ['-TERM', '-f', processPattern])
  for (let round = 0; round < 50 && isRunning(); round += 1) wait(200)
  if (isRunning()) throw new Error('Fioca non si chiude: chiudila a mano e rilancia npm run installa.')
}

// ! The previous copy is removed only once the new one is in its place.
rmSync(previous, { recursive: true, force: true })
if (existsSync(target)) renameSync(target, previous)
try {
  renameSync(incoming, target)
} catch (error) {
  if (existsSync(previous)) renameSync(previous, target)
  throw error
}
rmSync(previous, { recursive: true, force: true })
for (const otherPath of otherPaths) rmSync(otherPath, { recursive: true, force: true })
run('open', ['-a', target])
console.log('Fioca aggiornata in /Applications e riaperta.')
