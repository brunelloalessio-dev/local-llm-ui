import { OPERATION_NAMES, OPERATIONS, type OperationName, type Operation } from '../../shared/operations'
import type { ChatEvent, ChatStart, LumeApi, RemoteInfo } from '../../shared/types'
import { TESTI } from '../../shared/lingue/index'
import { CODE_KEY, SERVER_KEY, addressSpaceOf, savedCode } from './remoteFind'

/** The errors in the language of the screen: the page writes it on its root element. */
const pageTexts = () => TESTI[document.documentElement.lang === 'en' ? 'en' : 'it']
/** The error messages among them. */
const pageErrors = () => pageTexts().errors

// The bridge used when the interface runs in a browser: the same `LumeApi` as the window,
// made of requests to the computer where Fioca runs.
const listeners = new Set<(event: ChatEvent) => void>()
// The client in use, so that a new one can stop the old one.
let current: { base: string; ferma: () => void } | null = null

// One open client: where it polls, and whether a piece of the stream was missed.
type Session = {
  base: string
  stopped: boolean
  cursor: number | null
  gap: boolean
  pollTimer: number | null
  polling: boolean
}

/** Hands an event to everyone who is listening. */
function emit(event: ChatEvent): void {
  listeners.forEach((fn) => fn(event))
}

/**
 * Plans the next poll in place of the one already planned. None if nobody listens.
 *
 * @param session - the client being followed
 * @param delay - delay in milliseconds
 * @returns nothing
 */
function schedulePoll(session: Session, delay: number): void {
  if (session.pollTimer !== null) window.clearTimeout(session.pollTimer)
  session.pollTimer = listeners.size && !session.stopped ? window.setTimeout(() => void poll(session), delay) : null
}

/**
 * Follows the computer's answers, also those started from another device.
 * Asks for the events after the last one received, often while an answer is being written.
 *
 * @param session - the client being followed
 * @returns nothing
 */
async function poll(session: Session): Promise<void> {
  if (session.polling || session.stopped) return
  session.polling = true
  let delay = 2000
  try {
    const reply = await call<{
      items?: { n: number; event: ChatEvent }[]
      ultimo: number
      primo: number
      inCorso?: unknown
    }>(session, `/api/chat/poll?after=${session.cursor ?? -1}`)
    if (session.stopped) return
    applyPoll(session, reply)
    session.gap = false
    if (reply.inCorso) delay = 400
  } catch {
    session.gap = true
  } finally {
    session.polling = false
    schedulePoll(session, delay)
  }
}

/**
 * Applies one poll: a gap reads the whole state again, otherwise the new events are handed out.
 *
 * @param session - the client being followed
 * @param reply - what the computer sent
 * @returns nothing
 */
function applyPoll(
  session: Session,
  reply: { items?: { n: number; event: ChatEvent }[]; ultimo: number; primo: number; inCorso?: unknown }
): void {
  // After an interruption, or if the computer has already dropped some pieces, read the whole state again.
  if (session.cursor !== null && (session.gap || reply.ultimo < session.cursor || reply.primo > session.cursor + 1)) {
    session.cursor = reply.ultimo
    emit({ type: 'risincronizza' })
    return
  }
  if (session.cursor === null) {
    session.cursor = reply.ultimo
    if (reply.inCorso) emit({ type: 'risincronizza' })
    return
  }
  for (const item of reply.items || []) {
    session.cursor = item.n
    emit(item.event)
  }
}

/**
 * Adds the access code to a request, if there is one.
 *
 * @param init - options for `fetch`
 * @returns the same options with the `Authorization` header
 */
function withCode(init?: RequestInit): RequestInit {
  const code = savedCode()
  if (!code) return init || {}
  const headers = new Headers(init?.headers)
  headers.set('Authorization', `Bearer ${code}`)
  return { ...init, headers }
}

/**
 * One request to the computer.
 *
 * @param session - which computer
 * @param path - path starting with `/api/`
 * @param init - options for `fetch`
 * @param timeout - milliseconds before giving up
 * @returns the JSON of the answer
 * @throws If the computer is unreachable or answers with an error. The error carries
 *   `occupato` true when another answer is already being written.
 */
async function call<T>(session: Session, path: string, init?: RequestInit, timeout = 12_000): Promise<T> {
  let response: Response
  const abort = new AbortController()
  const timer = window.setTimeout(() => abort.abort(), timeout)
  const options = withCode(init)
  try {
    response = await fetch(`${session.base}${path}`, {
      ...options,
      signal: abort.signal,
      targetAddressSpace: addressSpaceOf(session.base)
    } as RequestInit)
  } catch {
    throw new Error(pageErrors().cannotReach)
  } finally {
    window.clearTimeout(timer)
  }
  return readAnswer<T>(response)
}

/**
 * Reads the JSON of an answer, or throws. A rejected code drops it and reloads the page.
 *
 * @param response - the answer
 * @returns the JSON
 */
async function readAnswer<T>(response: Response): Promise<T> {
  // The code is no longer valid: drop it and start again from the access screen.
  if (response.status === 401) {
    localStorage.removeItem(CODE_KEY)
    window.location.reload()
    throw new Error(pageErrors().needLinkFromSettings)
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string; occupato?: boolean } | null
    throw Object.assign(new Error(body?.error || pageErrors().computerFailed), {
      occupato: body?.occupato === true
    })
  }
  return response.json() as Promise<T>
}

/**
 * Every operation of the shared table becomes a method that makes its request.
 *
 * @param session - which computer
 * @returns the methods, one per operation name
 */
function operationMethods(session: Session): Record<string, (...args: unknown[]) => Promise<unknown>> {
  return Object.fromEntries(
    OPERATION_NAMES.map((name) => {
      const { metodo: method, percorso: path, corpo: body, attesa: timeout } = OPERATIONS[name] as Operation
      return [
        name,
        (...args: unknown[]) =>
          call(
            session,
            path,
            method === 'POST' ? { method: 'POST', body: JSON.stringify(body(...args)) } : undefined,
            timeout
          )
      ]
    })
  )
}

/**
 * Sends a message. A failure is an event, so the screen can keep the text and try again.
 *
 * @param session - which computer
 * @param request - the message
 * @returns nothing
 */
function startChat(session: Session, request: ChatStart): void {
  void (async () => {
    try {
      const started = await call<{ after?: number }>(session, '/api/chat', {
        method: 'POST',
        body: JSON.stringify(request)
      })
      // If nothing was being followed yet, start from where this answer begins.
      session.cursor ??= started.after ?? null
      schedulePoll(session, 200)
    } catch (error) {
      const busy = (error as { occupato?: boolean }).occupato === true
      emit({
        type: 'error',
        conversationId: request.conversationId,
        messageId: request.assistantId,
        message: error instanceof Error ? error.message : `${pageErrors().unreachable}.`,
        occupato: busy,
        // `perso`: the message did not get through, so the screen keeps it to send again.
        perso: !busy
      })
    }
  })()
}

/**
 * Asks the computer to stop the answer being written.
 *
 * @param session - which computer
 * @returns nothing
 */
function stopChat(session: Session): void {
  const options = withCode({ method: 'POST' })
  void fetch(`${session.base}/api/chat/stop`, {
    ...options,
    targetAddressSpace: addressSpaceOf(session.base)
  } as RequestInit)
    .then(() => schedulePoll(session, 100))
    .catch(() => undefined)
}

/**
 * Subscribes to the events. The first listener starts the poll.
 *
 * @param session - which computer
 * @param callback - receives each event
 * @returns how to unsubscribe
 */
function onChatEvent(session: Session, callback: (event: ChatEvent) => void): () => void {
  listeners.add(callback)
  schedulePoll(session, 0)
  return () => {
    listeners.delete(callback)
    if (!listeners.size && session.pollTimer !== null) window.clearTimeout(session.pollTimer)
  }
}

/**
 * Offers the phone's share sheet, or downloads the archive.
 *
 * @param defaultName - name without the extension
 * @param content - the JSON
 * @returns `{ ok: true }` once the file has been handed over
 */
async function saveArchive(defaultName: string, content: string): Promise<{ ok: true }> {
  const name = `${
    (defaultName || 'lume-archivio')
      .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
      .trim()
      .slice(0, 60) || 'lume-archivio'
  }.json`.replace(/\.json\.json$/, '.json')
  const file = new File([content.endsWith('\n') ? content : `${content}\n`], name, { type: 'application/json' })
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean }
  if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    await nav.share({ files: [file], title: pageTexts().computer.save.shareTitle })
    return { ok: true }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
  return { ok: true }
}

/**
 * Downloads one answer as Markdown.
 *
 * @param defaultName - name without the extension
 * @param content - the Markdown
 * @returns `{ ok: true }` once the download has started
 */
async function saveMarkdown(defaultName: string, content: string): Promise<{ ok: true }> {
  const blob = new Blob([content.endsWith('\n') ? content : `${content}\n`], { type: 'text/markdown' })
  const file = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = file
  link.download = `${
    (defaultName || 'risposta')
      .replace(/[^\p{L}\p{N}\s._-]+/gu, '')
      .trim()
      .slice(0, 60) || 'risposta'
  }.md`
  link.click()
  URL.revokeObjectURL(file)
  return { ok: true }
}

/**
 * What the phone does its own way, instead of asking the computer.
 *
 * @param session - which computer
 * @returns the methods that are not in the shared table
 */
function phoneMethods(session: Session): Omit<LumeApi, OperationName> {
  return {
    kind: 'remote',
    startChat: (request) => startChat(session, request),
    stopChat: () => stopChat(session),
    onChatEvent: (callback) => onChatEvent(session, callback),
    onCommand: () => () => undefined,
    quick: {
      start: () => undefined,
      open: () => undefined,
      close: () => undefined,
      size: () => undefined,
      // The phone has its own clipboard: there is no small window to offer it in.
      copied: async () => ''
    },
    // The ball in the background belongs to the computer's window.
    talk: {
      background: () => undefined,
      state: () => undefined,
      ended: () => undefined,
      back: () => undefined,
      stop: () => undefined,
      onState: () => () => undefined
    },
    salvaFile: saveArchive,
    exportMarkdown: saveMarkdown,
    // The PDF is printed by the window. The phone never shows the menu line.
    exportPdf: async () => ({ ok: false }),
    exportDocx: async () => ({ ok: false }),
    shareChat: async () => ({ ok: false }),
    macServiceState: async () => false,
    setMacService: async () => false,
    pickCopyFolder: async () => null,
    icloudCopyFolder: async () => null,
    autoCopyStatus: async () => ({ last: null, chats: null, error: '' }),
    // The phone never sees or changes the encryption: it is a matter of the computer's disk.
    encryption: {
      status: async () => ({ available: false, on: false, locked: false }),
      newPhrase: async () => ({ words: [], check: [1, 7] }),
      enable: async () => ({ ok: false, errore: '' }),
      usePhrase: async () => ({ ok: false, errore: '' }),
      showPhrase: async () => null,
      disable: async () => ({ ok: false, errore: '' }),
      openPasswords: async () => false
    },
    pickPython: async () => window.prompt(pageTexts().computer.save.pythonPrompt),
    openExternal: async (url) => {
      if (url.startsWith('http://') || url.startsWith('https://')) window.open(url, '_blank', 'noopener')
    },
    remoteInfo: async (): Promise<RemoteInfo> => ({ role: 'client', lanLink: null })
  }
}

/**
 * Builds the `LumeApi` that talks to a computer over HTTP, and stops the previous one.
 *
 * @param url Address of the computer.
 * @returns The api to put in `window.lume`.
 * @example window.lume = createRemoteApi('http://lume.local:8787')
 */
function createRemoteApi(url: string): LumeApi {
  const base = url.replace(/\/$/, '')
  current?.ferma()
  const session: Session = { base, stopped: false, cursor: null, gap: false, pollTimer: null, polling: false }
  current = {
    base,
    /** Ends the polling of this client for good. */
    ferma: () => {
      session.stopped = true
      if (session.pollTimer !== null) window.clearTimeout(session.pollTimer)
      session.pollTimer = null
    }
  }
  // A phone picked up again has missed some pieces. One listener per client, as before.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !listeners.size) return
    session.gap = true
    schedulePoll(session, 0)
  })
  schedulePoll(session, 0)
  return { ...operationMethods(session), ...phoneMethods(session) } as unknown as LumeApi
}

/**
 * Stores the address of the computer and, in a browser, points `window.lume` to it.
 *
 * @param url Address that answered.
 */
export function rememberServer(url: string): void {
  localStorage.setItem(SERVER_KEY, url)
  // ! Same address: keep the client, rebuilding it would lose its place among the events.
  if (window.lume?.kind === 'remote' && current?.base === url.replace(/\/$/, '')) return
  window.lume = createRemoteApi(url)
}
