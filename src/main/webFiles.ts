// The files of the web interface, served to phones and other computers.
import { existsSync, readFileSync, statSync } from 'fs'
import type { IncomingMessage, ServerResponse } from 'http'
import { extname, join, normalize, sep } from 'path'
import { gzipSync } from 'zlib'
import { app } from 'electron'
import { acceptsGzip, commonHeaders, json, sendBytes } from './httpAnswer'
import { computerTexts } from './language'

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
export function serveFile(req: IncomingMessage, res: ServerResponse): void {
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
