import { randomBytes, timingSafeEqual } from 'crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'http'
import { networkInterfaces } from 'os'
import { dirname, extname, join, normalize, sep } from 'path'
import { gzip, gzipSync } from 'zlib'
import { app, powerMonitor } from 'electron'
import { OPERATION_NAMES, OPERATIONS, type OperationName } from '../shared/operations'
import type { RemoteInfo } from '../shared/types'
import { avviaAnnuncio, fermaAnnuncio, indirizzoDiCasa, rinnovaAnnuncio } from './annuncio'
import { BUSY, replyInProgress, startChat, stopChat } from './chat'
import { readFrom, publish, latestNumber } from './eventStream'
import { isAllowedHost, isAllowedOrigin } from './guard'
import { chatRequest } from '../shared/requests'
import { isTestCopy, serverPort } from './paths'
import { creaServizio } from './servizio'
import { getSettings } from './store'

/** The public page. Filled in after the deploy. */
export const PAGINA_WEB = 'https://lume-lemon-eight.vercel.app'

/** What accesso.json holds: the secret asked of other devices. */
type Accesso = { token: string }

/**
 * Server state: current server, token, listening address, a counter that cancels stale
 * restarts, the last network error and whether another device ever connected.
 */
let server: Server | null = null
let accesso: Accesso = { token: '' }
let ascolto: '127.0.0.1' | '0.0.0.0' | null = null
let generazione = 0
let erroreRete: string | null = null
let visto = false

/**
 * Where the token is stored.
 *
 * @returns the path of accesso.json
 */
function fileAccesso(): string {
  return join(app.getPath('userData'), 'accesso.json')
}

/** Loads the access token, creating and saving a new one if there is none. */
function caricaAccesso(): void {
  try {
    const parsed = JSON.parse(readFileSync(fileAccesso(), 'utf8')) as Partial<Accesso>
    if (parsed.token && parsed.token.length >= 16) {
      accesso = { token: parsed.token }
      return
    }
  } catch {
    /* created below */
  }
  accesso = { token: randomBytes(24).toString('base64url') }
  const dir = dirname(fileAccesso())
  mkdirSync(dir, { recursive: true })
  writeFileSync(fileAccesso(), JSON.stringify(accesso, null, 2), 'utf8')
}

/**
 * A link that carries address and token to a device. The data sits after `#`, which browsers
 * do not send to the server.
 *
 * @param page - the page to open
 * @param api - the computer's address
 * @returns the link
 */
export function linkAccesso(page: string, api: string): string {
  const payload = Buffer.from(JSON.stringify({ url: api, token: accesso.token }), 'utf8').toString('base64url')
  return `${page.replace(/\/$/, '')}/#accesso=${payload}`
}

/**
 * What the window shows about connecting other devices.
 *
 * @returns links, addresses, error and whether a device was seen
 */
export function remoteInfo(): RemoteInfo {
  const host = indirizzoDiCasa()
  const lanApi = host ? `http://${host}:${serverPort()}` : null
  const lanLink = lanApi ? linkAccesso(lanApi, lanApi) : null
  // The test copy does not announce itself: lume.local would lead to the installed app.
  const nome = isTestCopy() ? null : `http://lume.local:${serverPort()}`
  return { role: 'host', lanLink, errore: erroreRete, indirizzo: lanApi, nome, visto }
}

/**
 * Whether another device has connected since startup.
 *
 * @returns true once one has
 */
export function dispositivoVisto(): boolean {
  return visto
}

/**
 * Whether a request comes from another device. The computer calling itself, even through its
 * home address, does not count.
 *
 * @param req - the request
 * @returns true for a different machine
 */
function altroDispositivo(req: IncomingMessage): boolean {
  const da = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '')
  if (!da || da === '::1' || da.startsWith('127.')) return false
  return !Object.values(networkInterfaces()).some((elenco) => elenco?.some((rete) => rete.address === da))
}

/**
 * Checks the bearer token in constant time.
 *
 * @param req - the request
 * @returns true if it matches
 */
function autorizzato(req: IncomingMessage): boolean {
  const header = String(req.headers.authorization || '')
  const got = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  const a = Buffer.from(got)
  const b = Buffer.from(accesso.token)
  if (a.length === 0 || a.length !== b.length) return false
  return timingSafeEqual(a, b)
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
  const pagina = PAGINA_WEB.replace(/\/$/, '')
  if (!isAllowedOrigin(origin, String(req.headers.host || ''), PAGINA_WEB)) return
  res.setHeader('Access-Control-Allow-Origin', origin)
  res.setHeader('Vary', 'Origin')
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  if (origin === pagina) res.setHeader('Access-Control-Allow-Private-Network', 'true')
}

/** Below this size compressing does not pay off. */
const DA_COMPRIMERE = 1024

/**
 * Whether the client accepts gzip.
 *
 * @param req - the request
 * @returns true if it does
 */
function accettaGzip(req: IncomingMessage): boolean {
  return /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))
}

/**
 * Headers common to every response with a body.
 *
 * @param req - the request
 * @param res - the response
 */
function intestazioni(req: IncomingMessage, res: ServerResponse): void {
  cors(req, res)
  res.setHeader('Vary', 'Origin, Accept-Encoding')
}

/**
 * Sends the body, unless the connection is already gone.
 *
 * @param res - the response
 * @param status - HTTP status
 * @param corpo - the bytes
 * @param compresso - whether they are gzipped
 */
function spedisci(res: ServerResponse, status: number, corpo: Buffer, compresso: boolean): void {
  if (res.destroyed || res.writableEnded) return
  if (compresso) res.setHeader('Content-Encoding', 'gzip')
  res.writeHead(status, { 'Content-Length': corpo.length })
  res.end(corpo)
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
  intestazioni(req, res)
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  const corpo = Buffer.from(JSON.stringify(body))
  if (corpo.length < DA_COMPRIMERE || !accettaGzip(req)) {
    spedisci(res, status, corpo, false)
    return
  }
  // Off the main path and at the lightest level: whole chats go out often.
  gzip(corpo, { level: 1 }, (errore, ridotto) => spedisci(res, status, errore ? corpo : ridotto, !errore))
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
        reject(new Error('Richiesta troppo grande'))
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
const TIPI: Record<string, string> = {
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
function cartellaWeb(): string | null {
  const candidati = [join(process.resourcesPath, 'web'), join(app.getAppPath(), 'out', 'web')]
  return candidati.find((dir) => existsSync(join(dir, 'index.html'))) ?? null
}

/**
 * Whether a path is a regular file.
 *
 * @param percorso - the path
 * @returns false also if it does not exist
 */
function eUnFile(percorso: string): boolean {
  try {
    return statSync(percorso).isFile()
  } catch {
    return false
  }
}

/** Extensions worth compressing, and the cache of compressed files. */
const DI_TESTO = new Set(['.html', '.js', '.mjs', '.webmanifest', '.css', '.svg', '.json'])
const compressi = new Map<string, { quando: number; corpo: Buffer }>()

/**
 * A file gzipped once, until it changes.
 *
 * @param file - the path
 * @returns the compressed bytes
 */
function fileCompresso(file: string): Buffer {
  const quando = statSync(file).mtimeMs
  const pronto = compressi.get(file)
  if (pronto?.quando === quando) return pronto.corpo
  const corpo = gzipSync(readFileSync(file))
  compressi.set(file, { quando, corpo })
  return corpo
}

/**
 * Serves a file of the web interface; unknown paths get the page. Paths outside the folder
 * are never read.
 *
 * @param req - the request
 * @param res - the response
 */
function serviFile(req: IncomingMessage, res: ServerResponse): void {
  const root = cartellaWeb()
  if (!root) {
    json(req, res, 404, { error: 'Pagina non presente su questo indirizzo.' })
    return
  }
  const url = new URL(req.url || '/', 'http://127.0.0.1')
  let relativo = decodeURIComponent(url.pathname)
  if (relativo === '/') relativo = '/index.html'
  const base = normalize(root + '/')
  const pieno = normalize(join(root, relativo))
  const dentro = pieno.startsWith(base)
  const esiste = dentro && eUnFile(pieno)
  const assets = join(root, 'assets') + sep
  // A file gone after an update: serving the page in its place would leave the phone black.
  if (!esiste && pieno.startsWith(assets)) {
    res.setHeader('Cache-Control', 'no-store')
    json(req, res, 404, { error: 'File non trovato.' })
    return
  }
  const pagina = join(root, 'index.html')
  const file = esiste ? pieno : pagina
  const estensione = extname(file)
  const compresso = DI_TESTO.has(estensione) && accettaGzip(req)
  const corpo = compresso ? fileCompresso(file) : readFileSync(file)
  intestazioni(req, res)
  res.setHeader('Content-Type', TIPI[estensione] || 'application/octet-stream')
  // Another site cannot put it in a frame. The page itself cannot say so: it only works as a header.
  // «self» because AggiornaPagina reloads it precisely in a frame.
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'")
  if (file.startsWith(assets)) {
    // In assets/ the name carries a hash of the content: the phone may keep them without asking.
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  } else if (esiste && file === pagina) {
    // The phone opens it from its own copy, even with the computer off: without a lifetime it would
    // ask the computer first. The page itself looks for new versions (AggiornaPagina).
    // 30 days, renewed at each connection: a broken version does not stay on the phone forever.
    res.setHeader('Cache-Control', 'max-age=2592000')
  } else if (estensione === '.html' || estensione === '.webmanifest' || file.endsWith('sw.js')) {
    res.setHeader('Cache-Control', 'no-store')
  }
  spedisci(res, 200, corpo, compresso)
}

/** The same operations the window uses, here called with `remoto: true`. */
const servizio = creaServizio(() => applicaRete())

/** Importing a backup brings photos and documents with it. */
const CORPO_MASSIMO: Partial<Record<OperationName, number>> = { importaArchivio: 32_000_000 }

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
      json(req, res, 400, { error: 'Richiesta non valida.' })
      return
    }
    if (replyInProgress()) {
      json(req, res, 409, { error: BUSY, occupato: true })
      return
    }
    const after = latestNumber()
    void startChat(publish, request)
    json(req, res, 200, { ok: true, after })
    return
  }
  const nome = OPERATION_NAMES.find(
    (candidato) => OPERATIONS[candidato].metodo === req.method && OPERATIONS[candidato].percorso === pathname
  )
  if (!nome) {
    json(req, res, 404, { error: 'Percorso sconosciuto.' })
    return
  }
  const corpo = req.method === 'POST' ? await bodyJson(req, CORPO_MASSIMO[nome]) : {}
  json(req, res, 200, await servizio[nome](corpo, { remoto: true }))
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
    rispondi(req, res)
  } catch {
    if (!res.headersSent) json(req, res, 400, { error: 'Richiesta non valida.' })
    else if (!res.writableEnded) res.end()
  }
}

/**
 * Checks host, origin and access code, then serves the API or a file.
 *
 * @param req - the request
 * @param res - the response
 */
function rispondi(req: IncomingMessage, res: ServerResponse): void {
  const host = String(req.headers.host || '')
  if (!isAllowedHost(host)) {
    json(req, res, 403, { error: 'Indirizzo non ammesso.' })
    return
  }
  const origin = String(req.headers.origin || '')
  const legge = req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS'
  // Another site cannot read the reply, but without this check the command would still run.
  if (!legge && origin && !isAllowedOrigin(origin, host, PAGINA_WEB)) {
    json(req, res, 403, { error: 'Richiesta da un altro sito.' })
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
    if (pathname !== '/api/health' && getSettings().richiediCodice && !autorizzato(req)) {
      json(req, res, 401, { error: 'Serve il link dal computer.' })
      return
    }
    if (pathname === '/api/state' && altroDispositivo(req)) visto = true
    void api(req, res, new URL(req.url || '/', 'http://127.0.0.1')).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error)
      if (!res.headersSent) json(req, res, 500, { error: message })
      else if (!res.writableEnded) res.end()
    })
    return
  }
  if (req.method === 'GET') {
    serviFile(req, res)
    return
  }
  json(req, res, 405, { error: 'Metodo non permesso.' })
}

/** Starts the server, or restarts it if the settings change who may connect. */
export function applicaRete(): void {
  const settings = getSettings()
  if (settings.richiediCodice) caricaAccesso()
  const host: '127.0.0.1' | '0.0.0.0' = settings.soloMac ? '127.0.0.1' : '0.0.0.0'
  if (server && ascolto === host) return
  const giro = ++generazione
  /** Creates and starts the server, unless a newer call has taken over. */
  const riparti = () => {
    if (giro !== generazione) return
    server = createServer(onRequest)
    ascolto = host
    erroreRete = null
    server.on('error', (error: NodeJS.ErrnoException) => {
      erroreRete =
        error.code === 'EADDRINUSE'
          ? `La porta ${serverPort()} è occupata: gli altri dispositivi non si collegano.`
          : 'La rete non è partita: gli altri dispositivi non si collegano.'
      console.error(erroreRete, error.message)
      server = null
      ascolto = null
    })
    server.listen(serverPort(), host, () => {
      if (giro !== generazione) return
      // The test copy does not present itself as lume.local: that name belongs to the installed app.
      if (host === '0.0.0.0' && !isTestCopy()) avviaAnnuncio(serverPort())
    })
  }
  if (!server) {
    riparti()
    return
  }
  const precedente = server
  server = null
  ascolto = null
  fermaAnnuncio()
  precedente.close(() => riparti())
}

/** Starts the network server and renews the announcement after sleep. */
export function startRemote(): void {
  applicaRete()
  powerMonitor?.on('resume', rinnovaAnnuncio)
}

/** Shuts the server and the announcement down. */
export function stopRemote(): void {
  generazione += 1
  fermaAnnuncio()
  server?.close()
  server = null
  ascolto = null
}
