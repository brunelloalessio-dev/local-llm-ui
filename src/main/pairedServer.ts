/**
 * The Fioca of another computer of the house, used and managed from this one. It is paired once with the code on its
 * screen; after that its pages open in a window of their own, over HTTPS.
 *
 * ! The key never reaches a page: this process adds it to the requests, and only to that address. The certificate must
 * be the one seen when it was paired: with any other, nothing is sent.
 */
import { request as httpRequest, type IncomingMessage } from 'node:http'
import { request } from 'node:https'
import { hostname } from 'node:os'
import { connect, type TLSSocket } from 'node:tls'
import { app, BrowserWindow, ipcMain, session, shell } from 'electron'
import type { OpenProblem, PairedServer, PairResult } from '../shared/devices'
import { isWindowLocked, onLocked } from './lock'
import { DEVICE_NAME_MAX, PAIRING_TIMEOUT_MS } from '../shared/limits'
import { peerAddress } from '../shared/peers'
import { boundedText, isObject, oneLine } from '../shared/validate'
import { forgetSealed, readSealed, writeSealed } from './storage/sealedFile'
import { fingerprintOf, markOf } from './tlsCertificate'
import { onlyHere, PAIR_PATH } from './tlsServer'

/** Where the key is, locked with the key of this computer. */
const FILE = 'paired-server.bin'
/** The part of the browser the window uses, apart from everything else. */
const PARTITION = 'persist:paired-server'

/** What is kept of the server. */
type Saved = { address: string; id: string; key: string; fingerprint: string }

/** The server paired with this computer, or null. */
function saved(): Saved | null {
  try {
    const value: unknown = JSON.parse(readSealed(FILE) ?? '')
    if (!isObject(value)) return null
    const [address, id, key, fingerprint] = [value.address, value.id, value.key, value.fingerprint].map((item) =>
      boundedText(item, 100)
    )
    return address && id && key && fingerprint ? { address, id, key, fingerprint } : null
  } catch {
    return null
  }
}

/** @returns what the window may know of the server: where it is, never the key */
export function pairedServer(): PairedServer | null {
  const server = saved()
  return server && { address: server.address, mark: markOf(server.fingerprint) }
}

/** Sends the code, and gives the answer with the certificate that came with it. */
function sendCode(address: string, code: string): Promise<{ status: number; body: unknown; fingerprint: string }> {
  return new Promise((resolve, reject) => {
    const answered = (res: IncomingMessage) => {
      const fingerprint = fingerprintOf((res.socket as TLSSocket).getPeerCertificate().raw)
      let text = ''
      res.on('data', (chunk: Buffer) => {
        text += chunk.toString('utf8')
        if (text.length > 5000) req.destroy(new Error('Too long'))
      })
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode ?? 0, body: JSON.parse(text), fingerprint })
        } catch {
          reject(new Error('Not Fioca'))
        }
      })
    }
    // Nobody vouches for the certificate: it is remembered now, as SSH does, and its mark is on both screens.
    const req = request(
      `https://${address}${PAIR_PATH}`,
      { method: 'POST', rejectUnauthorized: false, agent: false, timeout: PAIRING_TIMEOUT_MS },
      answered
    )
    req.on('timeout', () => req.destroy(new Error('Timeout')))
    req.on('error', reject)
    req.end(JSON.stringify({ code, name: oneLine(hostname().replace(/\.local$/, ''), DEVICE_NAME_MAX) }))
  })
}

/**
 * Pairs this computer with a server of the house.
 *
 * @param addressValue - the address on the screen of the server, not trusted: only one of the house
 * @param codeValue - the code on its screen, not trusted
 * @returns the server, or what went wrong
 */
export async function pairWith(addressValue: unknown, codeValue: unknown): Promise<PairResult> {
  const typed = boundedText(addressValue, 200)
    .trim()
    .replace(/^https:\/\//i, '')
  const address = onlyHere() && /^127\.0\.0\.1:\d+$/.test(typed) ? typed : peerAddress(typed)
  const code = boundedText(codeValue, 20).replace(/\s/g, '')
  if (!address || !/:\d+$/.test(address)) return { problem: 'address' }
  if (!/^\d{6}$/.test(code)) return { problem: 'code' }
  try {
    const { status, body, fingerprint } = await sendCode(address, code)
    if (status !== 200 || !isObject(body)) return { problem: 'code' }
    const [id, key] = [boundedText(body.id, 40), boundedText(body.key, 60)]
    if (!id || !key) return { problem: 'code' }
    if (!writeSealed(FILE, JSON.stringify({ address, id, key, fingerprint }))) return { problem: 'unsafe' }
    return { server: pairedServer()! }
  } catch {
    return { problem: 'silent' }
  }
}

/**
 * Knocks at the server before its pages open: a page kept by the browser would open also with nobody there.
 *
 * ! The certificate is looked at first, on a connection that has said nothing yet: only then the key is sent.
 *
 * @param server - the server
 * @returns what went wrong, or an empty text
 */
function knock(server: Saved): Promise<OpenProblem> {
  const { hostname: host, port } = new URL(`https://${server.address}`)
  return new Promise((resolve) => {
    const socket = connect({ host, port: Number(port), rejectUnauthorized: false }, () => {
      if (fingerprintOf(socket.getPeerCertificate().raw) !== server.fingerprint) {
        socket.destroy()
        return resolve('changed')
      }
      const headers = { Host: server.address, Authorization: `Bearer ${server.id}.${server.key}`, Connection: 'close' }
      const req = httpRequest({ createConnection: () => socket, path: '/api/health', headers }, (res) => {
        res.resume()
        resolve(res.statusCode === 200 ? '' : 'revoked')
      })
      req.on('error', () => resolve('silent'))
      req.end()
    })
    socket.setTimeout(PAIRING_TIMEOUT_MS, () => socket.destroy(new Error('Timeout')))
    socket.on('error', () => resolve('silent'))
  })
}

let window: BrowserWindow | null = null

/**
 * Opens the pages of the server in a window of their own.
 *
 * @returns what went wrong, or an empty text
 */
export async function openPairedServer(): Promise<OpenProblem> {
  const server = saved()
  if (!server) return 'none'
  if (window && !window.isDestroyed()) {
    window.focus()
    return ''
  }
  const problem = await knock(server)
  if (problem) return problem
  // Locked meanwhile: nothing opens over the lock.
  if (isWindowLocked()) return 'none'
  const origin = `https://${server.address}`
  const own = session.fromPartition(PARTITION)
  let changed = false
  own.setCertificateVerifyProc(({ certificate, hostname: name }, done) => {
    const same = origin.startsWith(`https://${name}`) && fingerprintOf(certificate.data) === server.fingerprint
    changed ||= !same
    done(same ? 0 : -2)
  })
  // ! Only to that address, and only over HTTPS.
  own.webRequest.onBeforeSendHeaders({ urls: [`${origin}/*`] }, ({ requestHeaders }, done) =>
    done({ requestHeaders: { ...requestHeaders, Authorization: `Bearer ${server.id}.${server.key}` } })
  )
  own.setPermissionRequestHandler((_contents, _permission, done) => done(false))
  const opened = new BrowserWindow({
    width: 1100,
    height: 800,
    minWidth: 360,
    title: `Fioca · ${server.address}`,
    webPreferences: { session: own, sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  window = opened
  opened.on('closed', () => (window = null))
  // The window stays on that server: a link goes to the browser, and only a link of the web.
  opened.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  /** Stops a page that would leave that server, by a link or by a redirect. */
  const stay = (event: { preventDefault: () => void }, url: string) => {
    if (new URL(url).origin !== origin) event.preventDefault()
  }
  opened.webContents.on('will-navigate', stay)
  opened.webContents.on('will-redirect', stay)
  try {
    await opened.loadURL(`${origin}/`)
    return ''
  } catch {
    if (!opened.isDestroyed()) opened.destroy()
    return changed ? 'changed' : 'silent'
  }
}

/** Forgets the server: the key goes, and what its pages kept here. */
export async function forgetPairedServer(): Promise<void> {
  window?.destroy()
  forgetSealed(FILE)
  if (app.isReady()) await session.fromPartition(PARTITION).clearStorageData()
}

// ! Its chats are chats too: with the lock on, that window goes away.
onLocked(() => window?.destroy())

ipcMain.handle('paired:read', () => pairedServer())
ipcMain.handle('paired:pair', (_event, address: unknown, code: unknown) => pairWith(address, code))
ipcMain.handle('paired:open', () => openPairedServer())
ipcMain.handle('paired:forget', () => forgetPairedServer())
