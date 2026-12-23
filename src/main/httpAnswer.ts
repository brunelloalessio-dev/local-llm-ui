// How the server on the network answers: headers, JSON, compression, and reading the body of a request up to a limit.
import type { IncomingMessage, ServerResponse } from 'http'
import { gzip } from 'zlib'
import { isAllowedOrigin } from './guard'
import { computerTexts } from './language'

/** The public page. Filled in after the deploy. */
export const WEB_PAGE = 'https://lume-lemon-eight.vercel.app'

/**
 * Adds the CORS headers, only for allowed origins.
 *
 * @param req - the request
 * @param res - the response
 */
export function cors(req: IncomingMessage, res: ServerResponse): void {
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
export function acceptsGzip(req: IncomingMessage): boolean {
  return /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))
}

/**
 * Headers common to every response with a body.
 *
 * @param req - the request
 * @param res - the response
 */
export function commonHeaders(req: IncomingMessage, res: ServerResponse): void {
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
export function sendBytes(res: ServerResponse, status: number, content: Buffer, compressed: boolean): void {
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
export function json(req: IncomingMessage, res: ServerResponse, status: number, body: unknown): void {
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
 * @returns the bytes; rejects and closes the connection if too big
 */
export function readBody(req: IncomingMessage, max = 1_000_000): Promise<Buffer> {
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
    req.on('end', () => resolve(Buffer.concat(chunks)))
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
export async function bodyJson(req: IncomingMessage, max?: number): Promise<Record<string, unknown>> {
  const raw = (await readBody(req, max)).toString('utf8')
  if (!raw) return {}
  const parsed = JSON.parse(raw) as unknown
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
  return parsed as Record<string, unknown>
}
