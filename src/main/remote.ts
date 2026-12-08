import { randomBytes, timingSafeEqual } from 'crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'fs'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'http'
import { networkInterfaces } from 'os'
import { dirname, extname, join, normalize, sep } from 'path'
import { gzip, gzipSync } from 'zlib'
import { app, powerMonitor } from 'electron'
import { NOMI_OPERAZIONI, OPERAZIONI, type NomeOperazione } from '../shared/operazioni'
import type { RemoteInfo } from '../shared/types'
import { avviaAnnuncio, fermaAnnuncio, indirizzoDiCasa, rinnovaAnnuncio } from './annuncio'
import { OCCUPATO, rispostaInCorso, startChat, stopChat } from './chat'
import { leggiDa, pubblica, ultimoNumero } from './flusso'
import { hostAmmesso, origineAmmessa } from './guardia'
import { richiestaChat } from '../shared/richieste'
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
let visto = false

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

export function linkAccesso(page: string, api: string): string {
  const payload = Buffer.from(JSON.stringify({ url: api, token: accesso.token }), 'utf8').toString('base64url')
  return `${page.replace(/\/$/, '')}/#accesso=${payload}`
}

export function remoteInfo(): RemoteInfo {
  const host = indirizzoDiCasa()
  const lanApi = host ? `http://${host}:${porta()}` : null
  const lanLink = lanApi ? linkAccesso(lanApi, lanApi) : null
  // La copia di prova non si annuncia: lume.local porterebbe all'app installata.
  const nome = inProva() ? null : `http://lume.local:${porta()}`
  return { role: 'host', lanLink, errore: erroreRete, indirizzo: lanApi, nome, visto }
}

export function dispositivoVisto(): boolean {
  return visto
}

/** Il computer che si chiama da solo, anche con l'indirizzo di casa, non conta. */
function altroDispositivo(req: IncomingMessage): boolean {
  const da = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '')
  if (!da || da === '::1' || da.startsWith('127.')) return false
  return !Object.values(networkInterfaces()).some((elenco) => elenco?.some((rete) => rete.address === da))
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

/** Sotto questa misura comprimere non ripaga. */
const DA_COMPRIMERE = 1024

function accettaGzip(req: IncomingMessage): boolean {
  return /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))
}

function intestazioni(req: IncomingMessage, res: ServerResponse): void {
  cors(req, res)
  res.setHeader('Vary', 'Origin, Accept-Encoding')
}

function spedisci(res: ServerResponse, status: number, corpo: Buffer, compresso: boolean): void {
  if (res.destroyed || res.writableEnded) return
  if (compresso) res.setHeader('Content-Encoding', 'gzip')
  res.writeHead(status, { 'Content-Length': corpo.length })
  res.end(corpo)
}

function json(req: IncomingMessage, res: ServerResponse, status: number, body: unknown): void {
  intestazioni(req, res)
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  const corpo = Buffer.from(JSON.stringify(body))
  if (corpo.length < DA_COMPRIMERE || !accettaGzip(req)) {
    spedisci(res, status, corpo, false)
    return
  }
  // A parte e al livello più leggero: le chat intere escono spesso.
  gzip(corpo, { level: 1 }, (errore, ridotto) => spedisci(res, status, errore ? corpo : ridotto, !errore))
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

const DI_TESTO = new Set(['.html', '.js', '.mjs', '.webmanifest', '.css', '.svg', '.json'])
const compressi = new Map<string, { quando: number; corpo: Buffer }>()

/** La pagina si comprime una volta sola, finché il file non cambia. */
function fileCompresso(file: string): Buffer {
  const quando = statSync(file).mtimeMs
  const pronto = compressi.get(file)
  if (pronto?.quando === quando) return pronto.corpo
  const corpo = gzipSync(readFileSync(file))
  compressi.set(file, { quando, corpo })
  return corpo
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
  const esiste = dentro && eUnFile(pieno)
  const assets = join(root, 'assets') + sep
  // Un file sparito con un aggiornamento: dare la pagina al suo posto lascerebbe il telefono sul nero.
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
  // Un altro sito non la mette in un riquadro. Nella pagina non si può dire: vale solo come intestazione.
  // «self» perché AggiornaPagina la ricarica proprio in un riquadro.
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'")
  if (file.startsWith(assets)) {
    // In assets/ il nome porta l'impronta del contenuto: il telefono può tenerli senza richiederli.
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  } else if (esiste && file === pagina) {
    // Il telefono la apre dalla sua copia, anche a computer spento: senza una durata chiederebbe
    // prima al computer. Le versioni nuove le cerca la pagina stessa (AggiornaPagina).
    // 30 giorni, rinnovati a ogni collegamento: una versione rotta non resta sul telefono per sempre.
    res.setHeader('Cache-Control', 'max-age=2592000')
  } else if (estensione === '.html' || estensione === '.webmanifest' || file.endsWith('sw.js')) {
    res.setHeader('Cache-Control', 'no-store')
  }
  spedisci(res, 200, corpo, compresso)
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
    json(req, res, 200, { ...leggiDa(after), inCorso: rispostaInCorso() })
    return
  }
  if (req.method === 'POST' && pathname === '/api/chat/stop') {
    stopChat()
    json(req, res, 200, { ok: true })
    return
  }
  if (req.method === 'POST' && pathname === '/api/chat') {
    const request = richiestaChat(await bodyJson(req, 4_000_000))
    if (!request) {
      json(req, res, 400, { error: 'Richiesta non valida.' })
      return
    }
    if (rispostaInCorso()) {
      json(req, res, 409, { error: OCCUPATO, occupato: true })
      return
    }
    const after = ultimoNumero()
    void startChat(pubblica, request)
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

export function applicaRete(): void {
  const settings = getSettings()
  if (settings.richiediCodice) caricaAccesso()
  const host: '127.0.0.1' | '0.0.0.0' = settings.soloMac ? '127.0.0.1' : '0.0.0.0'
  if (server && ascolto === host) return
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
      // La copia di prova non si presenta come lume.local: quel nome è dell'app installata.
      if (host === '0.0.0.0' && !inProva()) avviaAnnuncio(porta())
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

export function startRemote(): void {
  applicaRete()
  powerMonitor?.on('resume', rinnovaAnnuncio)
}

export function stopRemote(): void {
  generazione += 1
  fermaAnnuncio()
  server?.close()
  server = null
  ascolto = null
}
