import { randomBytes, timingSafeEqual } from 'crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'http'
import { networkInterfaces } from 'os'
import { dirname, join } from 'path'
import { app, powerMonitor } from 'electron'
import type { RemoteInfo } from '../shared/types'
import { startAnnouncing, stopAnnouncing, homeAddress, renewAnnouncement, announcedName } from './mdnsAnnouncer'
import { answerApi } from './apiRoutes'
import { isAllowedHost, isAllowedOrigin } from './guard'
import { tokenFromAccess } from '../shared/accessCode'
import { cors, json, WEB_PAGE } from './httpAnswer'
import { isTestCopy, serverPort } from './paths'
import { createService } from './service'
import { getSettings } from './store'
import { computerTexts } from './language'
import { onPairingOver } from './pairing'
import { applyTls, stopTls } from './tlsServer'
import { serveFile } from './webFiles'

/** The same operations the window uses, here called with `remoto: true`. */
const service = createService(() => applyNetwork())

/** What accesso.json holds: the secret asked of other devices. */
type Access = { token: string }

/**
 * Server state: current server, token, listening address, a counter that cancels stale
 * restarts, the last network error and whether another device ever connected.
 */
let server: Server | null = null
let access: Access = { token: '' }
let listeningOn: '127.0.0.1' | '0.0.0.0' | null = null
let generation = 0
let networkError: string | null = null
let seen = false

/**
 * Where the token is stored.
 *
 * @returns the path of accesso.json
 */
function accessFile(): string {
  return join(app.getPath('userData'), 'accesso.json')
}

/** Loads the access token, creating and saving a new one if there is none. */
function loadAccess(): void {
  try {
    const parsed = JSON.parse(readFileSync(accessFile(), 'utf8')) as Partial<Access>
    if (parsed.token && parsed.token.length >= 16) {
      access = { token: parsed.token }
      return
    }
  } catch {
    /* created below */
  }
  access = { token: randomBytes(24).toString('base64url') }
  const dir = dirname(accessFile())
  mkdirSync(dir, { recursive: true })
  writeFileSync(accessFile(), JSON.stringify(access, null, 2), 'utf8')
}

/**
 * A link that carries address and token to a device. The data sits after `#`, which browsers
 * do not send to the server.
 *
 * @param page - the page to open
 * @param api - the computer's address
 * @returns the link
 */
function accessLink(page: string, api: string): string {
  const payload = Buffer.from(JSON.stringify({ url: api, token: access.token }), 'utf8').toString('base64url')
  return `${page.replace(/\/$/, '')}/#accesso=${payload}`
}

/**
 * What the window shows about connecting other devices.
 *
 * @returns links, addresses, error and whether a device was seen
 */
export function remoteInfo(): RemoteInfo {
  const host = homeAddress()
  const lanApi = host ? `http://${host}:${serverPort()}` : null
  const lanLink = lanApi ? accessLink(lanApi, lanApi) : null
  // The test copy does not announce itself: lume.local would lead to the installed app.
  const name = isTestCopy() ? null : `http://${announcedName()}:${serverPort()}`
  return { role: 'host', lanLink, errore: networkError, indirizzo: lanApi, nome: name, visto: seen }
}

/**
 * Whether another device has connected since startup.
 *
 * @returns true once one has
 */
export function deviceSeen(): boolean {
  return seen
}

/**
 * Whether a request comes from another device. The computer calling itself, even through its
 * home address, does not count.
 *
 * @param req - the request
 * @returns true for a different machine
 */
function isOtherDevice(req: IncomingMessage): boolean {
  const address = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '')
  if (!address || address === '::1' || address.startsWith('127.')) return false
  return !Object.values(networkInterfaces()).some((list) => list?.some((network) => network.address === address))
}

/**
 * Compares two secrets in constant time.
 *
 * @param got what was sent
 * @param token the code kept on this computer
 * @returns true when they are the same
 */
function sameSecret(got: string, token: string): boolean {
  const a = Buffer.from(got)
  const b = Buffer.from(token)
  if (a.length === 0 || a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

/**
 * Checks the bearer token in constant time.
 * The value may be the code itself, or the `accesso=` text from the link a shortcut pastes.
 *
 * @param req - the request
 * @returns true if it matches
 */
function isAuthorized(req: IncomingMessage): boolean {
  const header = String(req.headers.authorization || '')
  const got = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (sameSecret(got, access.token)) return true
  const wrapped = tokenFromAccess(got)
  return wrapped ? sameSecret(wrapped, access.token) : false
}

/**
 * Entry point of the HTTP server: never lets an exception escape.
 *
 * @param req - the request
 * @param res - the response
 */
function onRequest(req: IncomingMessage, res: ServerResponse): void {
  // A badly written address must not crash the app.
  try {
    respond(req, res)
  } catch {
    if (!res.headersSent) json(req, res, 400, { error: computerTexts().errors.badRequest })
    else if (!res.writableEnded) res.end()
  }
}

/**
 * Checks host, origin and access code, then serves the API or a file.
 *
 * @param req - the request
 * @param res - the response
 */
function respond(req: IncomingMessage, res: ServerResponse): void {
  const host = String(req.headers.host || '')
  if (!isAllowedHost(host)) {
    json(req, res, 403, { error: computerTexts().errors.forbiddenAddress })
    return
  }
  const origin = String(req.headers.origin || '')
  const readOnly = req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS'
  // Another site cannot read the reply, but without this check the command would still run.
  if (!readOnly && origin && !isAllowedOrigin(origin, host, WEB_PAGE)) {
    json(req, res, 403, { error: computerTexts().errors.otherSite })
    return
  }
  if (req.method === 'OPTIONS') {
    cors(req, res)
    res.writeHead(204)
    res.end()
    return
  }
  const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname
  if (pathname.startsWith('/api/')) {
    if (pathname !== '/api/health' && getSettings().richiediCodice && !isAuthorized(req)) {
      json(req, res, 401, { error: computerTexts().errors.needLink })
      return
    }
    if (pathname === '/api/state' && isOtherDevice(req)) seen = true
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    void answerApi(req, res, url, { service, caller: { remoto: true } }).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error)
      if (!res.headersSent) json(req, res, 500, { error: message })
      else if (!res.writableEnded) res.end()
    })
    return
  }
  if (req.method === 'GET') {
    serveFile(req, res)
    return
  }
  json(req, res, 405, { error: computerTexts().errors.badMethod })
}

/** Starts the server, or restarts it if the settings change who may connect. */
export function applyNetwork(): void {
  const settings = getSettings()
  if (settings.richiediCodice) loadAccess()
  applyTls(service)
  const host: '127.0.0.1' | '0.0.0.0' = settings.soloMac ? '127.0.0.1' : '0.0.0.0'
  if (server && listeningOn === host) return
  const turn = ++generation
  /** Creates and starts the server, unless a newer call has taken over. */
  const restart = () => {
    if (turn !== generation) return
    server = createServer(onRequest)
    listeningOn = host
    networkError = null
    server.on('error', (error: NodeJS.ErrnoException) => {
      networkError =
        error.code === 'EADDRINUSE'
          ? computerTexts().errors.portBusy(serverPort())
          : computerTexts().errors.networkFailed
      console.error(networkError, error.message)
      server = null
      listeningOn = null
    })
    server.listen(serverPort(), host, () => {
      if (turn !== generation) return
      // The test copy does not present itself as lume.local: that name belongs to the installed app.
      if (host === '0.0.0.0' && !isTestCopy()) startAnnouncing(serverPort())
    })
  }
  if (!server) {
    restart()
    return
  }
  const previous = server
  server = null
  listeningOn = null
  stopAnnouncing()
  previous.close(() => restart())
}

/** Starts the network server and renews the announcement after sleep. */
export function startRemote(): void {
  onPairingOver(applyNetwork)
  applyNetwork()
  powerMonitor?.on('resume', renewAnnouncement)
}

/** Shuts the servers and the announcement down. */
export function stopRemote(): void {
  stopTls()
  generation += 1
  stopAnnouncing()
  server?.close()
  server = null
  listeningOn = null
}
