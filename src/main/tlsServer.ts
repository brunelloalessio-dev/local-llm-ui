/**
 * The second server, for the paired computers only: HTTPS on the port after the first one.
 *
 * ! It listens only while there is a computer paired, or a code on the screen of the server; never with «Only this
 * computer» on. Every request must carry the key of a paired computer: the one path that does not is the pairing
 * itself, which wants the code. Whatever is wrong, the answer is the same.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createServer, type Server } from 'node:https'
import type { Socket } from 'node:net'
import { app } from 'electron'
import { DEVICE_CONNECTIONS_EACH, DEVICE_CONNECTIONS_MAX, DEVICE_HELLO_MS, PAIRING_BODY_MAX } from '../shared/limits'
import { answerApi } from './apiRoutes'
import { listDevices, verifyDeviceKey } from './deviceKeys'
import { publish } from './eventStream'
import { isAllowedHost, isAllowedOrigin } from './guard'
import { bodyJson, json } from './httpAnswer'
import { computerTexts } from './language'
import { pairingOpen, redeemPairing } from './pairing'
import { isTestCopy, serverPort } from './paths'
import type { createService } from './service'
import { getSettings } from './store'
import { serverIdentity } from './tlsCertificate'
import { serveFile } from './webFiles'

type Service = ReturnType<typeof createService>

/** The path that pairs a computer. ! It travels: it must not be renamed. */
export const PAIR_PATH = '/api/pair'

let server: Server | null = null

/** @returns the port of this server */
export const tlsPort = (): number => serverPort() + 1

/** The paired computer whose key is in the request, or null. The header is `Bearer <id>.<key>`. */
function deviceOf(req: IncomingMessage) {
  const [, id, key] = /^Bearer ([0-9a-f]{16})\.([\w-]{43})$/.exec(String(req.headers.authorization ?? '')) ?? []
  return id && key ? verifyDeviceKey(id, key) : null
}

/** The one answer to whoever may not come in. */
const refuse = (req: IncomingMessage, res: ServerResponse): void =>
  json(req, res, 401, { error: computerTexts().errors.notPaired })

/** Pairs a computer that sent the right code, and hands it its key: the only time the key leaves here. */
async function pair(req: IncomingMessage, res: ServerResponse): Promise<void> {
  // The code is a few bytes: whoever sends them one by one is only keeping a place.
  const slow = setTimeout(() => req.destroy(), DEVICE_HELLO_MS)
  const body = await bodyJson(req, PAIRING_BODY_MAX).catch(() => ({}) as Record<string, unknown>)
  clearTimeout(slow)
  const paired = redeemPairing(body.code, body.name)
  if (!paired) return refuse(req, res)
  json(req, res, 200, paired)
  // The screen that shows the code sees the new computer.
  publish({ type: 'cambiato' })
}

/**
 * Lets in a paired computer, and nobody else.
 *
 * @param req - the request
 * @param res - the response
 * @param service - the operations
 */
async function answer(req: IncomingMessage, res: ServerResponse, service: Service): Promise<void> {
  const host = String(req.headers.host || '')
  const origin = String(req.headers.origin || '')
  // Another site open in a browser may not even try. The public page of Fioca has nothing to do here either.
  if (!isAllowedHost(host) || (origin && !isAllowedOrigin(origin, host, 'null:'))) return refuse(req, res)
  const url = new URL(req.url || '/', 'https://127.0.0.1')
  if (url.pathname === PAIR_PATH) return req.method === 'POST' && pairingOpen() ? pair(req, res) : refuse(req, res)
  const device = deviceOf(req)
  if (!device) return refuse(req, res)
  if (url.pathname.startsWith('/api/'))
    return answerApi(req, res, url, { service, caller: { remoto: true, device: { id: device.id, name: device.name } } })
  if (req.method === 'GET') return serveFile(req, res)
  refuse(req, res)
}

/** Two test copies on one computer talk to each other without opening anything to the house. ! Never the real app. */
export const onlyHere = (): boolean => !app.isPackaged && isTestCopy() && process.env.LUME_PAIR_LOCAL === '1'

/**
 * Keeps one address from taking every place: without a key a computer could sit there and keep the paired ones out.
 *
 * @param started - the server
 */
function limitEach(started: Server): void {
  const open = new Map<string, number>()
  started.on('connection', (socket: Socket) => {
    const from = socket.remoteAddress ?? ''
    const count = (open.get(from) ?? 0) + 1
    open.set(from, count)
    socket.once('close', () => {
      const left = (open.get(from) ?? 1) - 1
      if (left > 0) open.set(from, left)
      else open.delete(from)
    })
    if (count > DEVICE_CONNECTIONS_EACH) socket.destroy()
  })
}

/** Whether there is somebody to listen to. */
const wanted = (): boolean => (onlyHere() || !getSettings().soloMac) && (listDevices().length > 0 || pairingOpen())

/**
 * Starts the server when it is needed, and stops it when it is not.
 *
 * @param service - the operations, shared with the first server
 */
export function applyTls(service: Service): void {
  if (!wanted()) return stopTls()
  if (server) return
  const identity = serverIdentity()
  if (!identity) return
  const options = { ...identity, minVersion: 'TLSv1.3', handshakeTimeout: DEVICE_HELLO_MS } as const
  const started = createServer({ ...options, headersTimeout: DEVICE_HELLO_MS }, (req, res) => {
    answer(req, res, service).catch(() => {
      if (!res.headersSent) json(req, res, 400, { error: computerTexts().errors.badRequest })
      else if (!res.writableEnded) res.end()
    })
  })
  started.maxConnections = DEVICE_CONNECTIONS_MAX
  limitEach(started)
  started.on('error', (error) => {
    console.error('Paired computers:', error.message)
    if (server === started) server = null
  })
  started.listen(tlsPort(), onlyHere() ? '127.0.0.1' : '0.0.0.0')
  server = started
}

/** Stops the server at once, whoever is connected. */
export function stopTls(): void {
  server?.close()
  server?.closeAllConnections()
  server = null
}

/** @returns whether it is listening */
export const tlsListening = (): boolean => server?.listening === true

/**
 * Waits for the server to be ready, for the screen that shows the code.
 *
 * @returns false when it could not start, as when another program has its port
 */
export async function tlsReady(): Promise<boolean> {
  for (let tries = 0; tries < 20 && server && !server.listening; tries += 1)
    await new Promise((resolve) => setTimeout(resolve, 50))
  return tlsListening()
}
