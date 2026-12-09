import { spawn, spawnSync } from 'child_process'
import { app, BrowserWindow, dialog, net, shell } from 'electron'
import { createHash } from 'crypto'
import { chmodSync, createReadStream, createWriteStream, existsSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { basename, dirname, join } from 'path'
import { Readable } from 'stream'
import { pipeline } from 'stream/promises'
import { computerTexts } from './language'

/** The words of the updater, in the computer's language. */
const words = () => computerTexts().computer.update

/** The GitHub repository whose releases are the updates. */
const REPO = 'brunelloalessio-dev/local-llm-ui'

// Lume is now called Fioca: a disk image or an installed copy may still carry the old name.
const APP_NAMES = ['Fioca.app', 'Lume.app']
const INSTALLED_PATHS = APP_NAMES.map((name) => `/Applications/${name}`)

/** What is read from the GitHub API, and `FoundRelease`: the update that fits this computer. */
type Asset = { name?: string; browser_download_url?: string; digest?: string }
type FoundRelease = { version: string; url: string; name: string; digest?: string }
type Release = { tag_name?: string; assets?: Asset[] }

/**
 * Compares two version numbers.
 *
 * @param latest - the published version
 * @param current - the installed one
 * @returns true if `latest` is higher
 * @example isNewer('1.10.0', '1.9.3') // true
 */
function isNewer(latest: string, current: string): boolean {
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
function currentBundle(): string | null {
  const exe = app.getPath('exe')
  const marker = '.app/Contents/MacOS/'
  const index = exe.indexOf(marker)
  if (index === -1) return null
  return exe.slice(0, index + 4)
}

/**
 * Whether a release file suits this computer.
 *
 * @param name - the file name
 * @param platform - `process.platform`
 * @param arch - `process.arch`
 * @returns true for the `.exe` on Windows or the `.dmg` of the right chip on Mac
 */
export function isRightAsset(name: string, platform: string, arch: string): boolean {
  if (platform === 'win32') return name.endsWith('.exe')
  if (platform !== 'darwin' || !name.endsWith('.dmg')) return false
  return arch === 'arm64' ? name.includes('arm64') : !name.includes('arm64')
}

/**
 * Asks GitHub for the latest release.
 *
 * @returns the update, or null if there is none newer or no suitable file
 * @throws if GitHub answers with an error
 */
async function newerRelease(): Promise<FoundRelease | null> {
  const response = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Fioca'
    }
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(words().githubAnswered(response.status))
  const release = (await response.json()) as Release
  const version = String(release.tag_name || '').replace(/^v/, '')
  if (!version || !isNewer(version, app.getVersion())) return null
  const asset = (release.assets || []).find((item) => isRightAsset(item.name || '', process.platform, process.arch))
  if (!asset?.browser_download_url || !asset.name) return null
  return { version, url: asset.browser_download_url, name: basename(asset.name), digest: asset.digest }
}

/**
 * Downloads a file to disk.
 *
 * @param url - where from
 * @param destination - where to
 * @throws if the download fails
 */
async function downloadFile(url: string, destination: string): Promise<void> {
  const response = await net.fetch(url, {
    headers: { 'User-Agent': 'Fioca', Accept: 'application/octet-stream' }
  })
  if (!response.ok || !response.body) throw new Error(words().downloadStatus(response.status))
  const stream = Readable.fromWeb(response.body as import('stream/web').ReadableStream)
  await pipeline(stream, createWriteStream(destination))
}

/**
 * Checks a download against the sha256 GitHub declares for every file: a damaged one is not
 * installed. Without a declared digest nothing is checked.
 *
 * @param file - the downloaded file
 * @param digest - `sha256:…` as given by the API
 * @throws if they do not match
 */
export async function verifyDigest(file: string, digest: string | undefined): Promise<void> {
  const expected = /^sha256:([0-9a-f]{64})$/i.exec(digest || '')?.[1]
  if (!expected) return
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) hash.update(chunk as Buffer)
  if (hash.digest('hex') !== expected.toLowerCase()) throw new Error(words().wrongFile)
}

/**
 * Mounts a disk image (macOS).
 *
 * @param dmg - the image
 * @returns the mounted volume's path
 * @throws if it cannot be mounted
 */
function mountDmg(dmg: string): string {
  const result = spawnSync('hdiutil', ['attach', '-nobrowse', '-readonly', dmg], { encoding: 'utf8' })
  if (result.status !== 0) throw new Error(result.stderr || words().noDisk)
  const output = `${result.stdout || ''}\n${result.stderr || ''}`
  for (const line of output.split('\n')) {
    const volume = line
      .trim()
      .split(/\s+/)
      .find((part) => part.startsWith('/Volumes/'))
    if (volume) return volume
  }
  throw new Error(words().noVolume)
}

/**
 * The bash script that replaces the app after it quits and opens it again.
 * ! The old copy is removed only once the new one is in place.
 *
 * @param options.pid - the process to wait for
 * @param options.volume - the mounted disk image
 * @param options.dmg - the image, opened by hand if the swap fails
 * @param options.destinazione - the installed app
 * @returns the script text
 */
export function swapScript(options: { pid: number; volume: string; dmg: string; destinazione: string }): string {
  const { pid, volume, dmg, destinazione: destination } = options
  const name = APP_NAMES.find((candidate) => existsSync(join(volume, candidate))) ?? basename(destination)
  const source = join(volume, name)
  // The app takes the name it has on the disk: the old one is moved aside and kept if anything fails.
  const target = join(dirname(destination), name)
  const fresh = sh(`${target}.nuova`)
  const old = sh(`${destination}.vecchia`)
  const previous = sh(destination)
  const final = sh(target)
  return `#!/bin/bash
while kill -0 ${pid} 2>/dev/null; do sleep 0.2; done
rm -rf ${fresh} ${old}
if cp -R ${sh(source)} ${fresh} && mv ${previous} ${old} && rm -rf ${final} && mv ${fresh} ${final}; then
  rm -rf ${old}
  xattr -dr com.apple.quarantine ${final} || true
  hdiutil detach ${sh(volume)} -quiet || true
  open -a ${final}
else
  [ -d ${previous} ] || mv ${old} ${previous}
  rm -rf ${fresh}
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
 * @param destination - the installed app
 */
function swapAndReopen(volume: string, dmg: string, destination: string): void {
  const script = join(tmpdir(), 'lume-aggiorna.sh')
  writeFileSync(script, swapScript({ pid: process.pid, volume, dmg, destinazione: destination }), {
    mode: 0o755
  })
  chmodSync(script, 0o755)
  spawn('bash', [script], { detached: true, stdio: 'ignore' }).unref()
  app.quit()
}

/** The sentences of the updater, in the computer's language. */
type UpdateTexts = ReturnType<typeof words>

/**
 * An update message with one OK button. These are not attached to the window: it may already be gone.
 *
 * @param message - the sentence
 * @param detail - a second line, when there is one
 * @param type - info or a warning
 */
async function tell(message: string, detail: string | undefined, type: 'info' | 'warning'): Promise<void> {
  await dialog.showMessageBox({
    title: 'Fioca',
    type,
    message,
    ...(detail === undefined ? {} : { detail }),
    buttons: ['OK']
  })
}

/**
 * The newer release, after telling the user when a manual check finds nothing or fails.
 * A check that started on its own stays quiet.
 *
 * @param manual - asked from the menu
 * @param texts - the sentences
 * @returns the release, or null when there is nothing to install
 */
async function offeredRelease(manual: boolean, texts: UpdateTexts): Promise<FoundRelease | null> {
  try {
    const found = await newerRelease()
    if (found) return found
    if (manual) await tell(texts.upToDate(app.getVersion()), undefined, 'info')
    return null
  } catch (error) {
    if (!manual) return null
    const message = error instanceof Error ? error.message : String(error)
    await tell(texts.checkFailed, message, 'warning')
    return null
  }
}

/**
 * Asks whether to install the release that was found.
 *
 * @param window - parent of the dialog, if it is still open
 * @param texts - the sentences
 * @param version - the version found
 * @returns true when the user chooses to install
 */
async function confirmInstall(window: BrowserWindow | null, texts: UpdateTexts, version: string): Promise<boolean> {
  const notice = {
    title: 'Fioca',
    type: 'info' as const,
    message: texts.ready(version),
    detail: texts.readyDetail,
    buttons: [texts.install, texts.later],
    defaultId: 0,
    cancelId: 1
  }
  const choice =
    window && !window.isDestroyed() ? await dialog.showMessageBox(window, notice) : await dialog.showMessageBox(notice)
  return choice.response === 0
}

/**
 * Downloads the release and checks its sha256. The progress bar is removed either way.
 *
 * @param window - where the bar is shown; it may close during the download
 * @param found - the release
 * @param texts - the sentences
 * @returns the file, or null when the download failed and the user was told
 */
async function downloadRelease(
  window: BrowserWindow | null,
  found: FoundRelease,
  texts: UpdateTexts
): Promise<string | null> {
  const downloaded = join(app.getPath('temp'), found.name)
  // The window may be closed halfway through the download: Fioca stays on anyway.
  /** Shows download progress; 2 means «unknown», -1 removes the bar. */
  const setProgress = (value: number) => {
    if (window && !window.isDestroyed()) window.setProgressBar(value)
  }
  try {
    setProgress(2)
    await downloadFile(found.url, downloaded)
    await verifyDigest(downloaded, found.digest)
    setProgress(-1)
    return downloaded
  } catch (error) {
    setProgress(-1)
    const message = error instanceof Error ? error.message : String(error)
    await tell(texts.downloadFailed, message, 'warning')
    return null
  }
}

/**
 * Installs a downloaded release: the Windows installer, or on Mac the swap when Fioca
 * lives in Applications. Otherwise the disk image is opened so it can be dragged across.
 *
 * @param downloaded - the file
 * @param bundle - this app's `.app` folder, read before the download
 * @param texts - the sentences
 */
async function installRelease(downloaded: string, bundle: string | null, texts: UpdateTexts): Promise<void> {
  if (process.platform === 'win32') {
    // The Windows installer closes Fioca, updates it and opens it again.
    spawn(downloaded, [], { detached: true, stdio: 'ignore' }).unref()
    app.quit()
    return
  }
  if (!bundle || !INSTALLED_PATHS.includes(bundle)) {
    await shell.openPath(downloaded)
    return
  }
  try {
    const volume = mountDmg(downloaded)
    swapAndReopen(volume, downloaded, bundle)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await tell(texts.swapFailed, texts.swapDetail(message), 'warning')
    await shell.openPath(downloaded)
  }
}

/**
 * Looks for an update and, if the user agrees, installs it.
 *
 * @param window - parent of the dialogs, if open
 * @param manual - asked from the menu: then «up to date» and errors are shown too
 */
export async function checkForUpdates(window: BrowserWindow | null, manual: boolean): Promise<void> {
  const texts = words()
  if (!app.isPackaged || (process.platform !== 'darwin' && process.platform !== 'win32')) {
    if (manual) await tell(texts.onlyInstalled, undefined, 'info')
    return
  }
  const found = await offeredRelease(manual, texts)
  if (!found) return
  if (!(await confirmInstall(window, texts, found.version))) return
  // Read before the download, as the check always did: the path does not move, the moment stays.
  const bundle = currentBundle()
  const downloaded = await downloadRelease(window, found, texts)
  if (!downloaded) return
  await installRelease(downloaded, bundle, texts)
}
