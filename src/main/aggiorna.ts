import { spawn, spawnSync } from 'child_process'
import { app, BrowserWindow, dialog, net, shell } from 'electron'
import { chmodSync, createWriteStream, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { Readable } from 'stream'
import { pipeline } from 'stream/promises'

const REPO = 'brunelloalessio-dev/local-llm-ui'

type Asset = { name?: string; browser_download_url?: string }
type Release = { tag_name?: string; assets?: Asset[] }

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

function sh(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

function bundleAttuale(): string | null {
  const exe = app.getPath('exe')
  const marker = '.app/Contents/MacOS/'
  const index = exe.indexOf(marker)
  if (index === -1) return null
  return exe.slice(0, index + 4)
}

async function releaseRecente(): Promise<{ version: string; url: string; name: string } | null> {
  const response = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Lume'
    }
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`GitHub ha risposto ${response.status}`)
  const release = (await response.json()) as Release
  const version = String(release.tag_name || '').replace(/^v/, '')
  if (!version || !piuNuova(version, app.getVersion())) return null
  const asset = (release.assets || []).find((item) => {
    const name = item.name || ''
    return name.endsWith('.dmg') && (process.arch === 'arm64' ? name.includes('arm64') : true)
  })
  if (!asset?.browser_download_url) return null
  return { version, url: asset.browser_download_url, name: asset.name || `Lume-${version}.dmg` }
}

async function scarica(url: string, destinazione: string): Promise<void> {
  const response = await net.fetch(url, {
    headers: { 'User-Agent': 'Lume', Accept: 'application/octet-stream' }
  })
  if (!response.ok || !response.body) throw new Error(`Download non riuscito (${response.status})`)
  const flusso = Readable.fromWeb(response.body as import('stream/web').ReadableStream)
  await pipeline(flusso, createWriteStream(destinazione))
}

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

function sostituisciERiapri(volume: string, dmg: string): void {
  const origine = join(volume, 'Lume.app')
  const destinazione = '/Applications/Lume.app'
  const script = join(tmpdir(), 'lume-aggiorna.sh')
  writeFileSync(
    script,
    `#!/bin/bash
while kill -0 ${process.pid} 2>/dev/null; do sleep 0.2; done
rm -rf ${sh(destinazione)}
if cp -R ${sh(origine)} ${sh(destinazione)}; then
  xattr -dr com.apple.quarantine ${sh(destinazione)} || true
  hdiutil detach ${sh(volume)} -quiet || true
  open -a ${sh(destinazione)}
else
  hdiutil detach ${sh(volume)} -quiet || true
  open ${sh(dmg)}
fi
`,
    { mode: 0o755 }
  )
  chmodSync(script, 0o755)
  spawn('bash', [script], { detached: true, stdio: 'ignore' }).unref()
  app.quit()
}

export async function controllaAggiornamenti(finestra: BrowserWindow | null, manuale: boolean): Promise<void> {
  if (!app.isPackaged || process.platform !== 'darwin') {
    if (manuale) {
      await dialog.showMessageBox({
        type: 'info',
        message: 'Il controllo degli aggiornamenti è nell\'app installata.',
        buttons: ['OK']
      })
    }
    return
  }
  let trovato: { version: string; url: string; name: string } | null = null
  try {
    trovato = await releaseRecente()
  } catch (error) {
    if (!manuale) return
    const message = error instanceof Error ? error.message : String(error)
    await dialog.showMessageBox({ type: 'warning', message: 'Non riesco a cercare aggiornamenti.', detail: message, buttons: ['OK'] })
    return
  }
  if (!trovato) {
    if (manuale) {
      await dialog.showMessageBox({
        type: 'info',
        message: `Lume ${app.getVersion()} è aggiornato.`,
        buttons: ['OK']
      })
    }
    return
  }
  const avviso = {
    type: 'info' as const,
    message: `È pronta la versione ${trovato.version}`,
    detail: 'Lume scarica l\'aggiornamento, si chiude e si riapre. Le chat restano sul Mac.',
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
  const dmg = join(app.getPath('temp'), trovato.name)
  try {
    finestra?.setProgressBar(2)
    await scarica(trovato.url, dmg)
    finestra?.setProgressBar(-1)
  } catch (error) {
    finestra?.setProgressBar(-1)
    const message = error instanceof Error ? error.message : String(error)
    await dialog.showMessageBox({ type: 'warning', message: 'Download non riuscito.', detail: message, buttons: ['OK'] })
    return
  }
  if (bundle !== '/Applications/Lume.app') {
    await shell.openPath(dmg)
    return
  }
  try {
    const volume = monta(dmg)
    sostituisciERiapri(volume, dmg)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await dialog.showMessageBox({
      type: 'warning',
      message: 'Non riesco a sostituire l\'app da solo.',
      detail: `${message} Apro il disco: trascina Lume in Applicazioni.`,
      buttons: ['OK']
    })
    await shell.openPath(dmg)
  }
}
