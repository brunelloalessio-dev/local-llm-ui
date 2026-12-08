// Costruisce Fioca e sostituisce la copia in /Applications, poi la riapre.
// Le chat stanno in Application Support e non si toccano. I dmg in release/ restano.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'darwin') {
  console.error('Questo comando è per il Mac. Su Windows: npm run dist:win, poi apri l’installer in release/.')
  process.exit(1)
}

const radice = fileURLToPath(new URL('..', import.meta.url))
const uscita = 'release/locale'
// Il nome dell'app sta in package.json. Una copia con l'altro nome (Lume prima di Fioca) si toglie.
const nome = JSON.parse(readFileSync(`${radice}package.json`, 'utf8')).build.productName
const altri = ['Lume', 'Fioca'].filter((altro) => altro !== nome).map((altro) => `/Applications/${altro}.app`)
const costruita = `${radice}${uscita}/mac-arm64/${nome}.app`
const destinazione = `/Applications/${nome}.app`
const nuova = `${destinazione}.nuova`
const vecchia = `${destinazione}.vecchia`
const processo = `^/Applications/(Lume|Fioca)\\.app/Contents/MacOS/`

function esegui(comando, argomenti, env = {}) {
  execFileSync(comando, argomenti, { cwd: radice, stdio: 'inherit', env: { ...process.env, ...env } })
}

function aperta() {
  return spawnSync('pgrep', ['-f', processo]).status === 0
}

function aspetta(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

esegui('npm', ['run', 'build:web'])
esegui('npx', ['--no-install', 'electron-vite', 'build'])
esegui(
  'npx',
  ['--no-install', 'electron-builder', '--mac', 'dir', '--arm64', '--publish', 'never', `-c.directories.output=${uscita}`],
  { CSC_IDENTITY_AUTO_DISCOVERY: 'false' }
)
if (!existsSync(costruita)) throw new Error(`Manca ${costruita}`)

rmSync(nuova, { recursive: true, force: true })
esegui('ditto', [costruita, nuova])

if (aperta()) {
  spawnSync('pkill', ['-TERM', '-f', processo])
  for (let giro = 0; giro < 50 && aperta(); giro += 1) aspetta(200)
  if (aperta()) throw new Error('Fioca non si chiude: chiudila a mano e rilancia npm run installa.')
}

// La copia di prima si toglie solo quando la nuova è al suo posto.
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
