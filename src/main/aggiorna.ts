import { spawn, spawnSync } from 'child_process'
import { app, BrowserWindow, dialog, net, shell } from 'electron'
import { createHash } from 'crypto'
import { chmodSync, createReadStream, createWriteStream, existsSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { basename, dirname, join } from 'path'
import { Readable } from 'stream'
import { pipeline } from 'stream/promises'

/** The GitHub repository whose releases are the updates. */
const REPO = 'brunelloalessio-dev/local-llm-ui'

// Lume is now called Fioca: a disk image or an installed copy may still carry the old name.
const NOMI_APP = ['Fioca.app', 'Lume.app']
const INSTALLATE = NOMI_APP.map((nome) => `/Applications/${nome}`)

/** What is read from the GitHub API, and `Trovata`: the update that fits this computer. */
type Asset = { name?: string; browser_download_url?: string; digest?: string }
type Trovata = { version: string; url: string; name: string; digest?: string }
type Release = { tag_name?: string; assets?: Asset[] }

/**
 * Compares two version numbers.
 *
 * @param latest - the published version
 * @param current - the installed one
 * @returns true if `latest` is higher
 * @example piuNuova('1.10.0', '1.9.3') // true
 */
function piuNuova(latest: string, current: string): boolean {
  const a = latest.split('.').map((part) => Number(part) || 0)
  const b = current.split('.').map((part) => Number(part) || 0)
  for (let i = 0; i < 3; i += 1) {
    const left = a[i] || 0
    const right = b[i] || 0
    if (left > right) return true
    if (left < right) return false
  }
  return false
}

/**
 * Quotes a value for the shell script.
 *
 * @param value - any text, typically a path
 * @returns it between single quotes, with inner ones escaped
 */
function sh(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

/**
 * The `.app` folder this process runs from.
 *
 * @returns its path, or null outside a macOS bundle
 */
function bundleAttuale(): string | null {
  const exe = app.getPath('exe')
  const marker = '.app/Contents/MacOS/'
  const index = exe.indexOf(marker)
  if (index === -1) return null
  return exe.slice(0, index + 4)
}

/**
 * Whether a release file suits this computer.
 *
 * @param nome - the file name
 * @param piattaforma - `process.platform`
 * @param arch - `process.arch`
 * @returns true for the `.exe` on Windows or the `.dmg` of the right chip on Mac
 */
export function fileAdatto(nome: string, piattaforma: string, arch: string): boolean {
  if (piattaforma === 'win32') return nome.endsWith('.exe')
  if (piattaforma !== 'darwin' || !nome.endsWith('.dmg')) return false
  return arch === 'arm64' ? nome.includes('arm64') : !nome.includes('arm64')
}

/**
 * Asks GitHub for the latest release.
 *
 * @returns the update, or null if there is none newer or no suitable file
 * @throws if GitHub answers with an error
 */
async function releaseRecente(): Promise<Trovata | null> {
  const response = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Fioca'
    }
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`GitHub ha risposto ${response.status}`)
  const release = (await response.json()) as Release
  const version = String(release.tag_name || '').replace(/^v/, '')
  if (!version || !piuNuova(version, app.getVersion())) return null
  const asset = (release.assets || []).find((item) => fileAdatto(item.name || '', process.platform, process.arch))
  if (!asset?.browser_download_url || !asset.name) return null
  return { version, url: asset.browser_download_url, name: basename(asset.name), digest: asset.digest }
}

/**
 * Downloads a file to disk.
 *
 * @param url - where from
 * @param destinazione - where to
 * @throws if the download fails
 */
async function scarica(url: string, destinazione: string): Promise<void> {
  const response = await net.fetch(url, {
    headers: { 'User-Agent': 'Fioca', Accept: 'application/octet-stream' }
  })
  if (!response.ok || !response.body) throw new Error(`Download non riuscito (${response.status})`)
  const flusso = Readable.fromWeb(response.body as import('stream/web').ReadableStream)
  await pipeline(flusso, createWriteStream(destinazione))
}

/**
 * Checks a download against the sha256 GitHub declares for every file: a damaged one is not
 * installed. Without a declared digest nothing is checked.
 *
 * @param file - the downloaded file
 * @param digest - `sha256:…` as given by the API
 * @throws if they do not match
 */
export async function controllaImpronta(file: string, digest: string | undefined): Promise<void> {
  const attesa = /^sha256:([0-9a-f]{64})$/i.exec(digest || '')?.[1]
  if (!attesa) return
  const hash = createHash('sha256')
  for await (const pezzo of createReadStream(file)) hash.update(pezzo as Buffer)
  if (hash.digest('hex') !== attesa.toLowerCase()) throw new Error('Il file scaricato non corrisponde alla release.')
}

/**
 * Mounts a disk image (macOS).
 *
 * @param dmg - the image
 * @returns the mounted volume's path
 * @throws if it cannot be mounted
 */
function monta(dmg: string): string {
  const result = spawnSync('hdiutil', ['attach', '-nobrowse', '-readonly', dmg], { encoding: 'utf8' })
  if (result.status !== 0) throw new Error(result.stderr || 'Non riesco ad aprire il disco dell\'aggiornamento.')
  const output = `${result.stdout || ''}\n${result.stderr || ''}`
  for (const line of output.split('\n')) {
    const volume = line
      .trim()
      .split(/\s+/)
      .find((part) => part.startsWith('/Volumes/'))
    if (volume) return volume
  }
  throw new Error('Il disco dell\'aggiornamento non ha un volume.')
}

/**
 * The bash script that replaces the app after it quits and opens it again.
 * ! The old copy is removed only once the new one is in place.
 *
 * @param opzioni.pid - the process to wait for
 * @param opzioni.volume - the mounted disk image
 * @param opzioni.dmg - the image, opened by hand if the swap fails
 * @param opzioni.destinazione - the installed app
 * @returns the script text
 */
export function scriptSostituzione(opzioni: {
  pid: number
  volume: string
  dmg: string
  destinazione: string
}): string {
  const { pid, volume, dmg, destinazione } = opzioni
  const nome = NOMI_APP.find((candidato) => existsSync(join(volume, candidato))) ?? basename(destinazione)
  const origine = join(volume, nome)
  // The app takes the name it has on the disk: the old one is moved aside and kept if anything fails.
  const arrivo = join(dirname(destinazione), nome)
  const nuova = sh(`${arrivo}.nuova`)
  const vecchia = sh(`${destinazione}.vecchia`)
  const prima = sh(destinazione)
  const meta = sh(arrivo)
  return `#!/bin/bash
while kill -0 ${pid} 2>/dev/null; do sleep 0.2; done
rm -rf ${nuova} ${vecchia}
if cp -R ${sh(origine)} ${nuova} && mv ${prima} ${vecchia} && rm -rf ${meta} && mv ${nuova} ${meta}; then
  rm -rf ${vecchia}
  xattr -dr com.apple.quarantine ${meta} || true
  hdiutil detach ${sh(volume)} -quiet || true
  open -a ${meta}
else
  [ -d ${prima} ] || mv ${vecchia} ${prima}
  rm -rf ${nuova}
  hdiutil detach ${sh(volume)} -quiet || true
  open ${sh(dmg)}
fi
`
}

/**
 * Starts the replacement script, detached, and quits.
 *
 * @param volume - the mounted disk image
 * @param dmg - the image
 * @param destinazione - the installed app
 */
function sostituisciERiapri(volume: string, dmg: string, destinazione: string): void {
  const script = join(tmpdir(), 'lume-aggiorna.sh')
  writeFileSync(script, scriptSostituzione({ pid: process.pid, volume, dmg, destinazione }), {
    mode: 0o755
  })
  chmodSync(script, 0o755)
  spawn('bash', [script], { detached: true, stdio: 'ignore' }).unref()
  app.quit()
}

/**
 * Looks for an update and, if the user agrees, installs it.
 *
 * @param finestra - parent of the dialogs, if open
 * @param manuale - asked from the menu: then «up to date» and errors are shown too
 */
export async function controllaAggiornamenti(finestra: BrowserWindow | null, manuale: boolean): Promise<void> {
  if (!app.isPackaged || (process.platform !== 'darwin' && process.platform !== 'win32')) {
    if (manuale) {
      await dialog.showMessageBox({
        title: 'Fioca',
        type: 'info',
        message: 'Il controllo degli aggiornamenti è nell\'app installata.',
        buttons: ['OK']
      })
    }
    return
  }
  let trovato: Trovata | null = null
  try {
    trovato = await releaseRecente()
  } catch (error) {
    if (!manuale) return
    const message = error instanceof Error ? error.message : String(error)
    await dialog.showMessageBox({ title: 'Fioca', type: 'warning', message: 'Non riesco a cercare aggiornamenti.', detail: message, buttons: ['OK'] })
    return
  }
  if (!trovato) {
    if (manuale) {
      await dialog.showMessageBox({
        title: 'Fioca',
        type: 'info',
        message: `Fioca ${app.getVersion()} è aggiornato.`,
        buttons: ['OK']
      })
    }
    return
  }
  const avviso = {
    title: 'Fioca',
    type: 'info' as const,
    message: `È pronta la versione ${trovato.version}`,
    detail: 'Fioca scarica l\'aggiornamento, si chiude e si riapre. Le chat restano su questo computer.',
    buttons: ['Installa e riapri', 'Più tardi'],
    defaultId: 0,
    cancelId: 1
  }
  const scelta =
    finestra && !finestra.isDestroyed()
      ? await dialog.showMessageBox(finestra, avviso)
      : await dialog.showMessageBox(avviso)
  if (scelta.response !== 0) return
  const bundle = bundleAttuale()
  const scaricato = join(app.getPath('temp'), trovato.name)
  // The window may be closed halfway through the download: Fioca stays on anyway.
  /** Shows download progress; 2 means «unknown», -1 removes the bar. */
  const avanza = (valore: number) => {
    if (finestra && !finestra.isDestroyed()) finestra.setProgressBar(valore)
  }
  try {
    avanza(2)
    await scarica(trovato.url, scaricato)
    await controllaImpronta(scaricato, trovato.digest)
    avanza(-1)
  } catch (error) {
    avanza(-1)
    const message = error instanceof Error ? error.message : String(error)
    await dialog.showMessageBox({ title: 'Fioca', type: 'warning', message: 'Download non riuscito.', detail: message, buttons: ['OK'] })
    return
  }
  if (process.platform === 'win32') {
    // The Windows installer closes Fioca, updates it and opens it again.
    spawn(scaricato, [], { detached: true, stdio: 'ignore' }).unref()
    app.quit()
    return
  }
  if (!bundle || !INSTALLATE.includes(bundle)) {
    await shell.openPath(scaricato)
    return
  }
  try {
    const volume = monta(scaricato)
    sostituisciERiapri(volume, scaricato, bundle)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await dialog.showMessageBox({
      title: 'Fioca',
      type: 'warning',
      message: 'Non riesco a sostituire l\'app da solo.',
      detail: `${message} Apro il disco: trascina Fioca in Applicazioni.`,
      buttons: ['OK']
    })
    await shell.openPath(scaricato)
  }
}
