import { app } from 'electron'
import { spawn } from 'child_process'
import { existsSync } from 'fs'
import { join } from 'path'
import { LIMITS } from '../shared/types'

export type ToolPayload = {
  query?: string
  url?: string
  max_results?: number
  timelimit?: string
  error?: string
  results?: { title?: string; url?: string; snippet?: string; date?: string; source?: string }[]
  content?: string
  title?: string
  nota?: string
  truncated?: boolean
}

function scriptPath(): string {
  if (app.isPackaged) return join(process.resourcesPath, 'python', 'strumenti.py')
  return join(app.getAppPath(), 'python', 'strumenti.py')
}

function parseStdout(stdout: string): ToolPayload {
  const trimmed = stdout.trim()
  if (!trimmed) throw new Error('Lo script Python non ha restituito nulla.')
  try {
    return JSON.parse(trimmed) as ToolPayload
  } catch {
    const lines = trimmed.split('\n').map((line) => line.trim()).filter(Boolean)
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      if (!lines[i].startsWith('{')) continue
      try {
        return JSON.parse(lines[i]) as ToolPayload
      } catch {
        /* prova la riga precedente */
      }
    }
    throw new Error('Lo script Python ha risposto in un formato non valido.')
  }
}

export class ToolError extends Error {
  readonly missingPython: boolean

  constructor(message: string, missingPython: boolean) {
    super(message)
    this.missingPython = missingPython
  }
}

// Gli errori degli strumenti si leggono anche dal telefono: niente percorsi del computer.
const SENZA_PYTHON = 'Python non trovato. Sul computer, apri Impostazioni › Modello e controlla «Python per la ricerca web».'

export function runTool(
  pythonPath: string,
  cmd: 'web_search' | 'fetch_page',
  args: Record<string, unknown>,
  maxResults: number,
  signal?: AbortSignal,
  maxCaratteri?: number
): Promise<ToolPayload> {
  if (signal?.aborted) return Promise.reject(new ToolError('Interrotto.', false))
  const script = scriptPath()
  if (!existsSync(script)) {
    return Promise.reject(new ToolError('Manca un file di Fioca per la ricerca web. Reinstallala.', false))
  }
  if (!pythonPath || !existsSync(pythonPath)) {
    return Promise.reject(new ToolError(SENZA_PYTHON, true))
  }

  const payload: Record<string, unknown> = { cmd }
  if (cmd === 'web_search') {
    const requested = Number(args.max_results ?? maxResults)
    payload.query = String(args.query ?? '')
    payload.max_results = Math.min(
      LIMITS.maxResultsCap,
      Math.max(1, Number.isFinite(requested) ? Math.round(requested) : maxResults)
    )
    payload.max_results = Math.min(payload.max_results as number, maxResults)
    const timelimit = args.timelimit
    if (timelimit === 'd' || timelimit === 'w' || timelimit === 'm' || timelimit === 'y') {
      payload.timelimit = timelimit
    }
    // Certi modelli scrivono "true" tra virgolette.
    if (args.notizie === true || args.notizie === 'true') payload.notizie = true
  } else {
    payload.url = String(args.url ?? '')
    if (maxCaratteri) payload.max_caratteri = maxCaratteri
  }

  return new Promise((resolve, reject) => {
    const child = spawn(pythonPath, [script], {
      // Su Windows, senza, a ogni ricerca lampeggia una finestra nera.
      windowsHide: true,
      env: {
        ...process.env,
        PYTHONWARNINGS: 'ignore',
        PYTHONIOENCODING: 'utf-8'
      }
    })
    let stdout = ''
    let stderr = ''
    const attesa = cmd === 'fetch_page' ? 20_000 : 60_000
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      reject(new ToolError('Lo strumento ha impiegato troppo tempo ed è stato interrotto.', false))
    }, attesa)
    // Stop ferma anche la ricerca in corso, non solo quello che verrebbe dopo.
    const ferma = () => {
      clearTimeout(timer)
      child.kill('SIGKILL')
      reject(new ToolError('Interrotto.', false))
    }
    signal?.addEventListener('abort', ferma, { once: true })
    child.on('close', () => signal?.removeEventListener('abort', ferma))
    // Un processo già chiuso rifiuta la scrittura: senza ascoltatore l'app cadrebbe.
    child.stdin.on('error', () => undefined)
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk
    })
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk
    })
    child.on('error', (error) => {
      clearTimeout(timer)
      console.error(error)
      reject(new ToolError(SENZA_PYTHON, (error as NodeJS.ErrnoException).code === 'ENOENT'))
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      try {
        const parsed = parseStdout(stdout)
        if (code !== 0 && parsed.error) {
          reject(new ToolError(String(parsed.error), false))
          return
        }
        resolve(parsed)
      } catch (error) {
        // Il resoconto di Python è pieno di percorsi: resta nel registro del computer.
        if (stderr.trim()) console.error(stderr.trim().slice(0, 400))
        const missing = /No module named ['"]ddgs['"]/.test(stderr)
        const message = missing
          ? 'Nel Python scelto manca la libreria ddgs. Nella guida di Fioca c’è come installarla.'
          : error instanceof Error
            ? error.message
            : `Python uscito con codice ${code}`
        reject(new ToolError(message, false))
      }
    })
    child.stdin.write(JSON.stringify(payload))
    child.stdin.end()
  })
}
