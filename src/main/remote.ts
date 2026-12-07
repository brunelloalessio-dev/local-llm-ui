import { spawn, type ChildProcess } from 'child_process'
import { randomBytes, timingSafeEqual } from 'crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'http'
import { networkInterfaces } from 'os'
import { dirname, extname, join, normalize } from 'path'
import { app } from 'electron'
import { NOMI_OPERAZIONI, OPERAZIONI, type NomeOperazione } from '../shared/operazioni'
import type { ChatEvent, ChatStart, RemoteInfo } from '../shared/types'
import { startChat, stopChat } from './chat'
import { hostAmmesso, origineAmmessa } from './guardia'
import { inProva, porta } from './percorsi'
import { creaServizio } from './servizio'
import { getSettings } from './store'

/** Pagina pubblica. Si riempie dopo il deploy. */
export const PAGINA_WEB = 'https://lume-lemon-eight.vercel.app'

type Accesso = { token: string }

let server: Server | null = null
let accesso: Accesso = { token: '' }
let ascolto: '127.0.0.1' | '0.0.0.0' | null = null
let generazione = 0
let erroreRete: string | null = null

let feedSeq = 0
const feed: { n: number; event: ChatEvent }[] = []

function pubblica(event: ChatEvent): void {
  feed.push({ n: ++feedSeq, event })
  if (feed.length > 500) feed.splice(0, feed.length - 500)
}

function fileAccesso(): string {
  return join(app.getPath('userData'), 'accesso.json')
}

function caricaAccesso(): void {
  try {
    const parsed = JSON.parse(readFileSync(fileAccesso(), 'utf8')) as Partial<Accesso>
    if (parsed.token && parsed.token.length >= 16) {
      accesso = { token: parsed.token }
      return
    }
  } catch {
    /* si crea sotto */
  }
  accesso = { token: randomBytes(24).toString('base64url') }
  const dir = dirname(fileAccesso())
  mkdirSync(dir, { recursive: true })
  writeFileSync(fileAccesso(), JSON.stringify(accesso, null, 2), 'utf8')
}

function lanHost(): string | null {
  const nets = networkInterfaces()
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) return net.address
    }
  }
  return null
}

export function linkAccesso(page: string, api: string): string {
  const payload = Buffer.from(JSON.stringify({ url: api, token: accesso.token }), 'utf8').toString('base64url')
  return `${page.replace(/\/$/, '')}/#accesso=${payload}`
}

export function remoteInfo(): RemoteInfo {
  const host = lanHost()
  const lanApi = host ? `http://${host}:${porta()}` : null
  const lanLink = lanApi ? linkAccesso(lanApi, lanApi) : null
  return { role: 'host', lanLink, errore: erroreRete }
}

function autorizzato(req: IncomingMessage): boolean {
  const header = String(req.headers.authorization || '')
  const got = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  const a = Buffer.from(got)
  const b = Buffer.from(accesso.token)
  if (a.length === 0 || a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

function cors(req: IncomingMessage, res: ServerResponse): void {
  const origin = String(req.headers.origin || '')
  if (!origin) return
  const pagina = PAGINA_WEB.replace(/\/$/, '')
  if (!origineAmmessa(origin, String(req.headers.host || ''), PAGINA_WEB)) return
  res.setHeader('Access-Control-Allow-Origin', origin)
  res.setHeader('Vary', 'Origin')
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  if (origin === pagina) res.setHeader('Access-Control-Allow-Private-Network', 'true')
}

function json(req: IncomingMessage, res: ServerResponse, status: number, body: unknown): void {
  cors(req, res)
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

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

async function bodyJson(req: IncomingMessage, max?: number): Promise<Record<string, unknown>> {
  const raw = await readBody(req, max)
  if (!raw) return {}
  const parsed = JSON.parse(raw) as unknown
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
  return parsed as Record<string, unknown>
}

const TIPI: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  // Il lettore dei PDF è un modulo .mjs: senza questo tipo il browser non lo avvia.
  '.mjs': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
}

function cartellaWeb(): string | null {
  const candidati = [join(process.resourcesPath, 'web'), join(app.getAppPath(), 'out', 'web')]
  return candidati.find((dir) => existsSync(join(dir, 'index.html'))) ?? null
}

function eUnFile(percorso: string): boolean {
  try {
    return statSync(percorso).isFile()
  } catch {
    return false
  }
}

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
  const file = dentro && eUnFile(pieno) ? pieno : join(root, 'index.html')
  cors(req, res)
  const tipo = TIPI[extname(file)] || 'application/octet-stream'
  if (extname(file) === '.html' || extname(file) === '.webmanifest' || file.endsWith('sw.js')) {
    res.setHeader('Cache-Control', 'no-store')
  }
  res.writeHead(200, { 'Content-Type': tipo })
  res.end(readFileSync(file))
}

const servizio = creaServizio(() => applicaRete())

/** L'importazione di una copia porta con sé foto e documenti. */
const CORPO_MASSIMO: Partial<Record<NomeOperazione, number>> = { importaArchivio: 32_000_000 }

async function api(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
  const pathname = url.pathname
  if (pathname === '/api/health') {
    json(req, res, 200, { ok: true, name: 'lume', codice: getSettings().richiediCodice === true })
    return
  }
  if (req.method === 'GET' && pathname === '/api/chat/poll') {
    const after = Number(url.searchParams.get('after') || 0)
    json(req, res, 200, { items: feed.filter((item) => item.n > after) })
    return
  }
  if (req.method === 'POST' && pathname === '/api/chat/stop') {
    stopChat()
    json(req, res, 200, { ok: true })
    return
  }
  if (req.method === 'POST' && pathname === '/api/chat') {
    const request = (await bodyJson(req, 4_000_000)) as unknown as ChatStart
    const after = feedSeq
    void startChat(pubblica, request).catch((error: unknown) => {
      pubblica({
        type: 'error',
        conversationId: String(request.conversationId || ''),
        messageId: String(request.assistantId || ''),
        message: error instanceof Error ? error.message : String(error)
      })
    })
    json(req, res, 200, { ok: true, after })
    return
  }
  const nome = NOMI_OPERAZIONI.find(
    (candidato) => OPERAZIONI[candidato].metodo === req.method && OPERAZIONI[candidato].percorso === pathname
  )
  if (!nome) {
    json(req, res, 404, { error: 'Percorso sconosciuto.' })
    return
  }
  const corpo = req.method === 'POST' ? await bodyJson(req, CORPO_MASSIMO[nome]) : {}
  json(req, res, 200, await servizio[nome](corpo, { remoto: true }))
}

function onRequest(req: IncomingMessage, res: ServerResponse): void {
  // Un indirizzo scritto male non deve far cadere l'app.
  try {
    rispondi(req, res)
  } catch {
    if (!res.headersSent) json(req, res, 400, { error: 'Richiesta non valida.' })
    else if (!res.writableEnded) res.end()
  }
}

function rispondi(req: IncomingMessage, res: ServerResponse): void {
  const host = String(req.headers.host || '')
  if (!hostAmmesso(host)) {
    json(req, res, 403, { error: 'Indirizzo non ammesso.' })
    return
  }
  const origin = String(req.headers.origin || '')
  const legge = req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS'
  // Un altro sito non legge la risposta, ma senza questo controllo il comando partirebbe lo stesso.
  if (!legge && origin && !origineAmmessa(origin, host, PAGINA_WEB)) {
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
      json(req, res, 401, { error: 'Serve il link dal Mac.' })
      return
    }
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

let annuncio: ChildProcess | null = null

function annuncia(): void {
  // La copia di prova non si presenta come lume.local: quel nome è dell'app installata.
  if (process.platform !== 'darwin' || inProva()) return
  const ip = lanHost()
  if (!ip) return
  annuncio = spawn('dns-sd', ['-P', 'Lume', '_http._tcp', 'local', String(porta()), 'lume.local', ip], {
    stdio: 'ignore'
  })
}

export function applicaRete(): void {
  const settings = getSettings()
  if (settings.richiediCodice) caricaAccesso()
  const host: '127.0.0.1' | '0.0.0.0' = settings.soloMac ? '127.0.0.1' : '0.0.0.0'
  if (server && ascolto === host) {
    if (host === '127.0.0.1' && annuncio) {
      annuncio.kill()
      annuncio = null
    }
    return
  }
  const giro = ++generazione
  const riparti = () => {
    if (giro !== generazione) return
    server = createServer(onRequest)
    ascolto = host
    erroreRete = null
    server.on('error', (error: NodeJS.ErrnoException) => {
      erroreRete =
        error.code === 'EADDRINUSE'
          ? `La porta ${porta()} è occupata: gli altri dispositivi non si collegano.`
          : 'La rete non è partita: gli altri dispositivi non si collegano.'
      console.error(erroreRete, error.message)
      server = null
      ascolto = null
    })
    server.listen(porta(), host, () => {
      if (giro !== generazione) return
      if (host === '0.0.0.0') annuncia()
    })
  }
  if (!server) {
    riparti()
    return
  }
  const precedente = server
  server = null
  ascolto = null
  annuncio?.kill()
  annuncio = null
  precedente.close(() => riparti())
}

export function startRemote(): void {
  applicaRete()
}

export function stopRemote(): void {
  generazione += 1
  annuncio?.kill()
  annuncio = null
  server?.close()
  server = null
  ascolto = null
}
