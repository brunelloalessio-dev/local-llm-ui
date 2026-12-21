import { randomBytes, timingSafeEqual } from 'crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'http'
import { networkInterfaces } from 'os'
import { dirname, extname, join, normalize, sep } from 'path'
import { gzip, gzipSync } from 'zlib'
import { app, powerMonitor } from 'electron'
import { OPERATION_NAMES, OPERATIONS, type OperationName } from '../shared/operations'
import { KEPT_BODY_MAX, OCR_BATCH, OCR_IMAGE_MAX, VOICE_NOTE_MAX } from '../shared/limits'
import type { RemoteInfo } from '../shared/types'
import { startAnnouncing, stopAnnouncing, homeAddress, renewAnnouncement, announcedName } from './mdnsAnnouncer'
import { busyMessage, replyInProgress, startChat, stopChat } from './chat'
import { readFrom, publish, latestNumber } from './eventStream'
import { isAllowedHost, isAllowedOrigin } from './guard'
import { tokenFromAccess } from '../shared/accessCode'
import { chatRequest } from '../shared/requests'
import { isTestCopy, serverPort } from './paths'
import { createService } from './service'
import { getSettings } from './store'
import { computerTexts } from './language'

/** The public page. Filled in after the deploy. */
export const WEB_PAGE = 'https://lume-lemon-eight.vercel.app'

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
 * Adds the CORS headers, only for allowed origins.
 *
 * @param req - the request
 * @param res - the response
 */
function cors(req: IncomingMessage, res: ServerResponse): void {
  const origin = String(req.headers.origin || '')
  if (!origin) return
  const page = WEB_PAGE.replace(/\/$/, '')
  if (!isAllowedOrigin(origin, String(req.headers.host || ''), WEB_PAGE)) return
  res.setHeader('Access-Control-Allow-Origin', origin)
  res.setHeader('Vary', 'Origin')
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  if (origin === page) res.setHeader('Access-Control-Allow-Private-Network', 'true')
}

/** Below this size compressing does not pay off. */
const COMPRESS_FROM = 1024

/**
 * Whether the client accepts gzip.
 *
 * @param req - the request
 * @returns true if it does
 */
function acceptsGzip(req: IncomingMessage): boolean {
  return /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))
}

/**
 * Headers common to every response with a body.
 *
 * @param req - the request
 * @param res - the response
 */
function commonHeaders(req: IncomingMessage, res: ServerResponse): void {
  cors(req, res)
  res.setHeader('Vary', 'Origin, Accept-Encoding')
}

/**
 * Sends the body, unless the connection is already gone.
 *
 * @param res - the response
 * @param status - HTTP status
 * @param content - the bytes
 * @param compressed - whether they are gzipped
 */
function sendBytes(res: ServerResponse, status: number, content: Buffer, compressed: boolean): void {
  if (res.destroyed || res.writableEnded) return
  if (compressed) res.setHeader('Content-Encoding', 'gzip')
  res.writeHead(status, { 'Content-Length': content.length })
  res.end(content)
}

/**
 * Answers with JSON, compressed when it is worth it.
 *
 * @param req - the request
 * @param res - the response
 * @param status - HTTP status
 * @param body - the value to serialise
 */
function json(req: IncomingMessage, res: ServerResponse, status: number, body: unknown): void {
  commonHeaders(req, res)
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  // ! Paths of this computer's files stay here.
  const content = Buffer.from(JSON.stringify(body, (key, value) => (key === 'originalPath' ? undefined : value)))
  if (content.length < COMPRESS_FROM || !acceptsGzip(req)) {
    sendBytes(res, status, content, false)
    return
  }
  // Off the main path and at the lightest level: whole chats go out often.
  gzip(content, { level: 1 }, (error, reduced) => sendBytes(res, status, error ? content : reduced, !error))
}

/**
 * Reads the request body up to a limit.
 *
 * @param req - the request
 * @param max - bytes allowed
 * @returns the text; rejects and closes the connection if too big
 */
function readBody(req: IncomingMessage, max = 1_000_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > max) {
        reject(new Error(computerTexts().errors.tooLarge))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

/**
 * Reads the body as a JSON object.
 *
 * @param req - the request
 * @param max - bytes allowed
 * @returns the object, empty if the body is empty or not an object
 * @throws on invalid JSON or an oversized body
 */
async function bodyJson(req: IncomingMessage, max?: number): Promise<Record<string, unknown>> {
  const raw = await readBody(req, max)
  if (!raw) return {}
  const parsed = JSON.parse(raw) as unknown
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
  return parsed as Record<string, unknown>
}

/** Content types of the page's files. */
const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  // The PDF reader is an .mjs module: without this type the browser will not run it.
  '.mjs': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
}

/**
 * Where the built web interface is.
 *
 * @returns the folder, or null if not built
 */
function webFolder(): string | null {
  const candidates = [join(process.resourcesPath, 'web'), join(app.getAppPath(), 'out', 'web')]
  return candidates.find((dir) => existsSync(join(dir, 'index.html'))) ?? null
}

/**
 * Whether a path is a regular file.
 *
 * @param path - the path
 * @returns false also if it does not exist
 */
function isFile(path: string): boolean {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

/** Extensions worth compressing, and the cache of compressed files. */
const TEXT_TYPES = new Set(['.html', '.js', '.mjs', '.webmanifest', '.css', '.svg', '.json'])
const compressedFiles = new Map<string, { quando: number; corpo: Buffer }>()

/**
 * A file gzipped once, until it changes.
 *
 * @param file - the path
 * @returns the compressed bytes
 */
function compressedFile(file: string): Buffer {
  const modified = statSync(file).mtimeMs
  const cached = compressedFiles.get(file)
  if (cached?.quando === modified) return cached.corpo
  const content = gzipSync(readFileSync(file))
  compressedFiles.set(file, { quando: modified, corpo: content })
  return content
}

/**
 * Serves a file of the web interface; unknown paths get the page. Paths outside the folder
 * are never read.
 *
 * @param req - the request
 * @param res - the response
 */
function serveFile(req: IncomingMessage, res: ServerResponse): void {
  const root = webFolder()
  if (!root) {
    json(req, res, 404, { error: computerTexts().errors.notOnThisAddress })
    return
  }
  const url = new URL(req.url || '/', 'http://127.0.0.1')
  let relative = decodeURIComponent(url.pathname)
  if (relative === '/') relative = '/index.html'
  const base = normalize(root + '/')
  const full = normalize(join(root, relative))
  const inside = full.startsWith(base)
  const exists = inside && isFile(full)
  const assets = join(root, 'assets') + sep
  // A file gone after an update: serving the page in its place would leave the phone black.
  if (!exists && full.startsWith(assets)) {
    res.setHeader('Cache-Control', 'no-store')
    json(req, res, 404, { error: computerTexts().errors.fileNotFound })
    return
  }
  const page = join(root, 'index.html')
  const file = exists ? full : page
  const extension = extname(file)
  const compressed = TEXT_TYPES.has(extension) && acceptsGzip(req)
  const content = compressed ? compressedFile(file) : readFileSync(file)
  commonHeaders(req, res)
  res.setHeader('Content-Type', CONTENT_TYPES[extension] || 'application/octet-stream')
  // Another site cannot put it in a frame. The page itself cannot say so: it only works as a header.
  // «self» because PageUpdater reloads it precisely in a frame.
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'")
  if (file.startsWith(assets)) {
    // In assets/ the name carries a hash of the content: the phone may keep them without asking.
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  } else if (exists && file === page) {
    // The phone opens it from its own copy, even with the computer off: without a lifetime it would
    // ask the computer first. The page itself looks for new versions (PageUpdater).
    // 30 days, renewed at each connection: a broken version does not stay on the phone forever.
    res.setHeader('Cache-Control', 'max-age=2592000')
  } else if (extension === '.html' || extension === '.webmanifest' || file.endsWith('sw.js')) {
    res.setHeader('Cache-Control', 'no-store')
  }
  sendBytes(res, 200, content, compressed)
}

/** The same operations the window uses, here called with `remoto: true`. */
const service = createService(() => applyNetwork())

/** Importing a backup brings photos and documents with it; a photographed sheet comes as pictures, a voice note as sound. */
const MAX_BODY: Partial<Record<OperationName, number>> = {
  importaArchivio: 32_000_000,
  tieni: KEPT_BODY_MAX,
  salvaTenuta: KEPT_BODY_MAX,
  aggiungiFotoDocumento: OCR_BATCH * OCR_IMAGE_MAX,
  // Base64 takes four letters for three bytes.
  trascriviVocale: Math.ceil(VOICE_NOTE_MAX / 3) * 4 + 1000
}

/**
 * Routes an `/api/…` request. ! These paths must not be renamed: installed pages use them.
 *
 * @param req - the request
 * @param res - the response
 * @param url - the parsed address
 */
async function api(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
  const pathname = url.pathname
  if (pathname === '/api/health') {
    json(req, res, 200, { ok: true, name: 'lume', codice: getSettings().richiediCodice === true })
    return
  }
  if (req.method === 'GET' && pathname === '/api/chat/poll') {
    const after = Number(url.searchParams.get('after') || 0)
    json(req, res, 200, { ...readFrom(after), inCorso: replyInProgress() })
    return
  }
  if (req.method === 'POST' && pathname === '/api/chat/stop') {
    stopChat()
    json(req, res, 200, { ok: true })
    return
  }
  if (req.method === 'POST' && pathname === '/api/chat') {
    const request = chatRequest(await bodyJson(req, 4_000_000))
    if (!request) {
      json(req, res, 400, { error: computerTexts().errors.badRequest })
      return
    }
    if (replyInProgress()) {
      json(req, res, 409, { error: busyMessage(), occupato: true })
      return
    }
    const after = latestNumber()
    void startChat(publish, request)
    json(req, res, 200, { ok: true, after })
    return
  }
  const name = OPERATION_NAMES.find(
    (candidate) => OPERATIONS[candidate].metodo === req.method && OPERATIONS[candidate].percorso === pathname
  )
  if (!name) {
    json(req, res, 404, { error: computerTexts().errors.unknownPath })
    return
  }
  const content = req.method === 'POST' ? await bodyJson(req, MAX_BODY[name]) : {}
  json(req, res, 200, await service[name](content, { remoto: true }))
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
    void api(req, res, new URL(req.url || '/', 'http://127.0.0.1')).catch((error: unknown) => {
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
  applyNetwork()
  powerMonitor?.on('resume', renewAnnouncement)
}

/** Shuts the server and the announcement down. */
export function stopRemote(): void {
  generation += 1
  stopAnnouncing()
  server?.close()
  server = null
  listeningOn = null
}
