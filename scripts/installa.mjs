// Builds Fioca and replaces the copy in /Applications, then opens it again. Mac only.
// ! The chats live in Application Support and are not touched. The dmg files in release/ stay.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'darwin') {
  console.error('Questo comando è per il Mac. Su Windows: npm run dist:win, poi apri l’installer in release/.')
  process.exit(1)
}

const radice = fileURLToPath(new URL('..', import.meta.url))
const uscita = 'release/locale'
// The name of the app is in package.json. A copy with the other name (Lume before Fioca) is removed.
const nome = JSON.parse(readFileSync(`${radice}package.json`, 'utf8')).build.productName
const altri = ['Lume', 'Fioca'].filter((altro) => altro !== nome).map((altro) => `/Applications/${altro}.app`)
const costruita = `${radice}${uscita}/mac-arm64/${nome}.app`
const destinazione = `/Applications/${nome}.app`
// The new copy waits next to the old one, so the swap is just two renames.
const nuova = `${destinazione}.nuova`
const vecchia = `${destinazione}.vecchia`
const processo = `^/Applications/(Lume|Fioca)\\.app/Contents/MacOS/`

/**
 * Runs a command from the root of the repository, showing its output. Throws if it fails.
 *
 * @param {string} comando Program to run.
 * @param {string[]} argomenti Its arguments.
 * @param {Record<string, string>} [env] Variables added to the current ones.
 */
function esegui(comando, argomenti, env = {}) {
  execFileSync(comando, argomenti, { cwd: radice, stdio: 'inherit', env: { ...process.env, ...env } })
}

/**
 * Whether an installed copy, with either name, is running.
 *
 * @returns {boolean}
 */
function aperta() {
  return spawnSync('pgrep', ['-f', processo]).status === 0
}

/**
 * Stops the script for a while, without async code.
 *
 * @param {number} ms Milliseconds to wait.
 */
function aspetta(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

esegui('npm', ['run', 'build:web'])
esegui('npx', ['--no-install', 'electron-vite', 'build'])
// Not signed: it is a copy for this computer only, and no certificate is looked for.
esegui(
  'npx',
  ['--no-install', 'electron-builder', '--mac', 'dir', '--arm64', '--publish', 'never', `-c.directories.output=${uscita}`],
  { CSC_IDENTITY_AUTO_DISCOVERY: 'false' }
)
if (!existsSync(costruita)) throw new Error(`Manca ${costruita}`)

rmSync(nuova, { recursive: true, force: true })
esegui('ditto', [costruita, nuova])

// Asked to close nicely, with up to 10 seconds to do it.
if (aperta()) {
  spawnSync('pkill', ['-TERM', '-f', processo])
  for (let giro = 0; giro < 50 && aperta(); giro += 1) aspetta(200)
  if (aperta()) throw new Error('Fioca non si chiude: chiudila a mano e rilancia npm run installa.')
}

// ! The previous copy is removed only once the new one is in its place.
rmSync(vecchia, { recursive: true, force: true })
if (existsSync(destinazione)) renameSync(destinazione, vecchia)
try {
  renameSync(nuova, destinazione)
} catch (errore) {
  if (existsSync(vecchia)) renameSync(vecchia, destinazione)
  throw errore
}
rmSync(vecchia, { recursive: true, force: true })
for (const altra of altri) rmSync(altra, { recursive: true, force: true })
esegui('open', ['-a', destinazione])
console.log('Fioca aggiornata in /Applications e riaperta.')
