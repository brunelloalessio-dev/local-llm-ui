import { NOMI_OPERAZIONI, OPERAZIONI, type NomeOperazione, type Operazione } from '../../shared/operazioni'
import type { ChatEvent, ChatStart, LumeApi, RemoteInfo } from '../../shared/types'

/**
 * The bridge used when the interface runs in a browser: the same `LumeApi` as the window,
 * made of requests to the computer where Fioca runs.
 */
// ! The `lume-…` keys are already stored on people's phones: do not rename them.
const PORTA = 8787
const CHIAVE = 'lume-server'
const CHIAVE_CODICE = 'lume-codice'
const FISSI = ['http://127.0.0.1:8787', 'http://localhost:8787', 'http://lume.local:8787']

/**
 * Decodes the access data carried by a link: base64url of a small JSON.
 *
 * @param payload Value of `accesso=` in the address.
 * @returns Server address and code, or null if the value is not valid.
 */
function decodificaAccesso(payload: string): { url?: string; token?: string } | null {
  try {
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4))
    const bytes = Uint8Array.from(atob(b64 + pad), (c) => c.charCodeAt(0))
    const data = JSON.parse(new TextDecoder().decode(bytes)) as { url?: string; token?: string }
    if (!data || typeof data !== 'object') return null
    return data
  } catch {
    return null
  }
}

/**
 * Takes address and code from a link opened with `#accesso=…`, stores them
 * and removes them from the address bar, so the code is not left in sight.
 */
export function leggiHashAccesso(): void {
  const match = location.hash.match(/(?:^#|[?&])accesso=([^&]+)/)
  if (!match) return
  const data = decodificaAccesso(decodeURIComponent(match[1]))
  if (data?.token) localStorage.setItem(CHIAVE_CODICE, data.token)
  if (data?.url) localStorage.setItem(CHIAVE, data.url)
  history.replaceState(null, '', location.pathname + location.search)
}

/**
 * The access code this browser holds.
 *
 * @returns The code, or an empty string.
 */
export function codiceSalvato(): string {
  return localStorage.getItem(CHIAVE_CODICE) || ''
}

// Runs on import, before anything tries to reach the computer.
leggiHashAccesso()

/** Kind of network address, as the browser classifies it for requests from a public page. */
type Spazio = 'local' | 'loopback'

/**
 * Says whether an address is this very device or another one at home.
 *
 * @param url Server address.
 * @returns `loopback` for this device, `local` otherwise.
 */
function spazioDi(url: string): Spazio {
  return /127\.0\.0\.1|localhost/.test(url) ? 'loopback' : 'local'
}

/**
 * Asks an address whether Fioca is there, giving up after 700 ms.
 *
 * @param url Server address, without a final slash.
 * @returns `ok` if it is Fioca, `codice` if it asks for an access code.
 */
async function sonda(url: string): Promise<{ ok: boolean; codice: boolean }> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 700)
  try {
    // ! `targetAddressSpace` lets a public https page ask the home network, after a permission. Keep it on every request.
    const response = await fetch(`${url}/api/health`, {
      signal: controller.signal,
      targetAddressSpace: spazioDi(url)
    } as RequestInit)
    if (!response.ok) return { ok: false, codice: false }
    const body = (await response.json()) as { ok?: boolean; name?: string; codice?: boolean }
    return { ok: body.ok === true && body.name === 'lume', codice: body.codice === true }
  } catch {
    return { ok: false, codice: false }
  } finally {
    window.clearTimeout(timer)
  }
}

/**
 * Says whether Fioca answers at an address.
 *
 * @param url Server address.
 * @returns True if it does.
 */
async function vivo(url: string): Promise<boolean> {
  const esito = await sonda(url)
  return esito.ok
}

/**
 * Says whether the user still has to give this computer's access code.
 *
 * @param url Server address.
 * @returns True if the computer answers, wants a code and this browser has none.
 */
export async function chiedeCodice(url: string): Promise<boolean> {
  const esito = await sonda(url)
  return esito.ok && esito.codice && !codiceSalvato()
}

/**
 * Says whether an IPv4 address belongs to a private network, such as a home one.
 *
 * @param ip Address in dotted form.
 * @returns True for 10.x, 192.168.x and 172.16–31.x.
 */
function privato(ip: string): boolean {
  const parti = ip.split('.').map(Number)
  const a = parti[0]
  const b = parti[1]
  if (a === 10) return true
  if (a === 192 && b === 168) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  return false
}

/**
 * Finds the private addresses of this device by looking at its WebRTC candidates,
 * as a page has no other way. Many browsers hide them, and then the list is empty.
 *
 * @returns The addresses found within 800 ms.
 */
function indirizziLocali(): Promise<string[]> {
  return new Promise((resolve) => {
    const trovati = new Set<string>()
    let chiuso = false
    /** Closes the connection and answers, only once. */
    const fine = () => {
      if (chiuso) return
      chiuso = true
      try {
        pc.close()
      } catch {
        /* already closed */
      }
      resolve([...trovati])
    }
    const pc = new RTCPeerConnection({ iceServers: [] })
    pc.createDataChannel('lume')
    pc.onicecandidate = (event) => {
      if (!event.candidate) {
        fine()
        return
      }
      const match = event.candidate.candidate.match(/(\d+\.\d+\.\d+\.\d+)/)
      if (match && privato(match[1])) trovati.add(match[1])
    }
    void pc.createOffer().then((offer) => pc.setLocalDescription(offer))
    window.setTimeout(fine, 800)
  })
}

/**
 * Tries many addresses, 24 at a time, and stops at the first where Fioca answers.
 *
 * @param url Addresses to try, the likeliest first.
 * @returns The first that answers, or null.
 */
async function primaViva(url: string[]): Promise<string | null> {
  let trovato: string | null = null
  const coda = [...url]
  const lavoratori = Array.from({ length: Math.min(24, Math.max(coda.length, 1)) }, async () => {
    while (!trovato && coda.length) {
      const candidato = coda.shift()
      if (!candidato || trovato) return
      if (await vivo(candidato)) trovato = candidato
    }
  })
  await Promise.all(lavoratori)
  return trovato
}

// The search under way, so that two callers do not scan the network twice.
let inCorso: Promise<string | null> | null = null

/**
 * Looks for the computer, scanning the whole home network if needed.
 *
 * @returns Its address, or null if not found.
 */
export function cercaServer(): Promise<string | null> {
  if (inCorso) return inCorso
  inCorso = esegui().finally(() => {
    inCorso = null
  })
  return inCorso
}

/**
 * The light search, which can be repeated: only the likely addresses, not the whole network.
 *
 * @returns The address that answers, or null.
 */
export async function ripassaServer(): Promise<string | null> {
  // A page served by Fioca talks to its own address, even on another port.
  if (location.protocol === 'http:' && (await vivo(location.origin))) return location.origin
  const salvato = localStorage.getItem(CHIAVE)
  return primaViva([...(salvato ? [salvato] : []), ...FISSI])
}

/**
 * The full search: likely addresses first, then every host of each local /24 network.
 *
 * @returns The address that answers, or null.
 */
async function esegui(): Promise<string | null> {
  const diretto = await ripassaServer()
  if (diretto) return diretto
  const locali = await indirizziLocali()
  const rete = new Set<string>()
  for (const ip of locali) {
    const pezzi = ip.split('.')
    const prefisso = pezzi.slice(0, 3).join('.')
    for (let host = 1; host <= 254; host += 1) rete.add(`http://${prefisso}.${host}:${PORTA}`)
  }
  if (!rete.size) return null
  return primaViva([...rete])
}

/** In a browser, forgets the stored address and reloads the page to search again. */
export function dimenticaServer(): void {
  if (window.lume?.kind !== 'remote') return
  localStorage.removeItem(CHIAVE)
  window.location.reload()
}

/**
 * Reads the browser permission to reach the local network.
 *
 * @returns `prompt` or `denied` as the browser says, `granted` for anything else,
 *   `unknown` where the browser does not know this permission.
 */
export async function permessoRete(): Promise<'granted' | 'prompt' | 'denied' | 'unknown'> {
  try {
    const stato = await navigator.permissions.query({ name: 'local-network' as PermissionName })
    if (stato.state === 'prompt' || stato.state === 'denied') return stato.state
    return 'granted'
  } catch {
    return 'unknown'
  }
}

// ! Outside `createRemoteApi`: subscribers stay even when the client is rebuilt with another address.
const listeners = new Set<(event: ChatEvent) => void>()
// The client in use, so that a new one can stop the old one.
let attuale: { base: string; ferma: () => void } | null = null

/**
 * Builds the `LumeApi` that talks to a computer over HTTP, and stops the previous one.
 *
 * @param url Address of the computer.
 * @returns The api to put in `window.lume`.
 * @example window.lume = createRemoteApi('http://lume.local:8787')
 */
export function createRemoteApi(url: string): LumeApi {
  const base = url.replace(/\/$/, '')
  attuale?.ferma()
  let fermato = false
  // `cursore` is the number of the last event received, `buco` says some may have been missed,
  // `giro` is the timer of the next poll and `inGiro` is true while one is running.
  let cursore: number | null = null
  let buco = false
  let giro: number | null = null
  let inGiro = false

  /** Hands an event to everyone who is listening. */
  const manda = (event: ChatEvent) => listeners.forEach((fn) => fn(event))

  /**
   * Plans the next poll in place of the one already planned. None if nobody listens.
   *
   * @param ritardo Delay in milliseconds.
   */
  function programma(ritardo: number): void {
    if (giro !== null) window.clearTimeout(giro)
    giro = listeners.size && !fermato ? window.setTimeout(() => void segui(), ritardo) : null
  }

  attuale = {
    base,
    /** Ends the polling of this client for good. */
    ferma: () => {
      fermato = true
      if (giro !== null) window.clearTimeout(giro)
      giro = null
    }
  }

  /**
   * Follows the computer's answers, also those started from another device.
   * Asks for the events after the last one received, often while an answer is being written.
   */
  async function segui(): Promise<void> {
    if (inGiro || fermato) return
    inGiro = true
    let ritardo = 2000
    try {
      const letto = await call<{
        items?: { n: number; event: ChatEvent }[]
        ultimo: number
        primo: number
        inCorso?: unknown
      }>(`/api/chat/poll?after=${cursore ?? -1}`)
      if (fermato) return
      // After an interruption, or if the computer has already dropped some pieces, read the whole state again.
      if (cursore !== null && (buco || letto.ultimo < cursore || letto.primo > cursore + 1)) {
        cursore = letto.ultimo
        manda({ type: 'risincronizza' })
      } else if (cursore === null) {
        cursore = letto.ultimo
        if (letto.inCorso) manda({ type: 'risincronizza' })
      } else {
        for (const voce of letto.items || []) {
          cursore = voce.n
          manda(voce.event)
        }
      }
      buco = false
      if (letto.inCorso) ritardo = 400
    } catch {
      buco = true
    } finally {
      inGiro = false
      programma(ritardo)
    }
  }

  // A phone picked up again has missed some pieces.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !listeners.size) return
    buco = true
    programma(0)
  })

  /**
   * Adds the access code to a request, if there is one.
   *
   * @param init Options for `fetch`.
   * @returns The same options with the `Authorization` header.
   */
  function conCodice(init?: RequestInit): RequestInit {
    const codice = codiceSalvato()
    if (!codice) return init || {}
    const headers = new Headers(init?.headers)
    headers.set('Authorization', `Bearer ${codice}`)
    return { ...init, headers }
  }

  /**
   * One request to the computer.
   *
   * @param path Path starting with `/api/`.
   * @param init Options for `fetch`.
   * @param attesa Milliseconds before giving up.
   * @returns The JSON of the answer.
   * @throws If the computer is unreachable or answers with an error. The error carries
   *   `occupato` true when another answer is already being written.
   */
  async function call<T>(path: string, init?: RequestInit, attesa = 12_000): Promise<T> {
    let response: Response
    const tempo = new AbortController()
    const scaduto = window.setTimeout(() => tempo.abort(), attesa)
    const richiesto = conCodice(init)
    try {
      response = await fetch(`${base}${path}`, {
        ...richiesto,
        signal: tempo.signal,
        targetAddressSpace: spazioDi(base)
      } as RequestInit)
    } catch {
      throw new Error('Non raggiungo il computer. Controlla che Fioca sia aperta e che siate sulla stessa rete.')
    } finally {
      window.clearTimeout(scaduto)
    }
    // The code is no longer valid: drop it and start again from the access screen.
    if (response.status === 401) {
      localStorage.removeItem(CHIAVE_CODICE)
      window.location.reload()
      throw new Error('Serve il link dalle Impostazioni sul computer.')
    }
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string; occupato?: boolean } | null
      throw Object.assign(new Error(body?.error || 'Il computer ha risposto con un errore.'), {
        occupato: body?.occupato === true
      })
    }
    return response.json() as Promise<T>
  }

  // Every operation of the shared table becomes a method that makes its request.
  const operazioni = Object.fromEntries(
    NOMI_OPERAZIONI.map((nome) => {
      const { metodo, percorso, corpo, attesa } = OPERAZIONI[nome] as Operazione
      return [
        nome,
        (...argomenti: unknown[]) =>
          call(
            percorso,
            metodo === 'POST' ? { method: 'POST', body: JSON.stringify(corpo(...argomenti)) } : undefined,
            attesa
          )
      ]
    })
  )

  /** What the phone does its own way, instead of asking the computer. */
  const proprie: Omit<LumeApi, NomeOperazione> = {
    kind: 'remote',
    startChat: (request: ChatStart) => {
      void (async () => {
        try {
          const partita = await call<{ after?: number }>('/api/chat', { method: 'POST', body: JSON.stringify(request) })
          // If nothing was being followed yet, start from where this answer begins.
          cursore ??= partita.after ?? null
          programma(200)
        } catch (error) {
          const occupato = (error as { occupato?: boolean }).occupato === true
          manda({
            type: 'error',
            conversationId: request.conversationId,
            messageId: request.assistantId,
            message: error instanceof Error ? error.message : 'Non raggiungo il computer.',
            occupato,
            // `perso`: the message did not get through, so the screen keeps it to send again.
            perso: !occupato
          })
        }
      })()
    },
    stopChat: () => {
      const richiesto = conCodice({ method: 'POST' })
      void fetch(`${base}/api/chat/stop`, {
        ...richiesto,
        targetAddressSpace: spazioDi(base)
      } as RequestInit)
        .then(() => programma(100))
        .catch(() => undefined)
    },
    onChatEvent: (callback) => {
      listeners.add(callback)
      programma(0)
      return () => {
        listeners.delete(callback)
        if (!listeners.size && giro !== null) window.clearTimeout(giro)
      }
    },
    onCommand: () => () => undefined,
    // The phone offers its share sheet; elsewhere the file is downloaded.
    salvaFile: async (defaultName, content) => {
      const nome = `${(defaultName || 'lume-archivio').replace(/[^\p{L}\p{N}\s._-]+/gu, '').trim().slice(0, 60) || 'lume-archivio'}.json`.replace(/\.json\.json$/, '.json')
      const file = new File([content.endsWith('\n') ? content : `${content}\n`], nome, { type: 'application/json' })
      const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean }
      if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: 'Copia di Fioca' })
        return { ok: true }
      }
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = nome
      link.click()
      URL.revokeObjectURL(url)
      return { ok: true }
    },
    exportMarkdown: async (defaultName, content) => {
      const blob = new Blob([content.endsWith('\n') ? content : `${content}\n`], { type: 'text/markdown' })
      const file = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = file
      link.download = `${(defaultName || 'risposta').replace(/[^\p{L}\p{N}\s._-]+/gu, '').trim().slice(0, 60) || 'risposta'}.md`
      link.click()
      URL.revokeObjectURL(file)
      return { ok: true }
    },
    pickPython: async () => window.prompt('Percorso di Python sul computer'),
    openExternal: async (url) => {
      if (url.startsWith('http://') || url.startsWith('https://')) window.open(url, '_blank', 'noopener')
    },
    remoteInfo: async (): Promise<RemoteInfo> => ({ role: 'client', lanLink: null })
  }
  programma(0)
  return { ...operazioni, ...proprie } as unknown as LumeApi
}

/**
 * Says whether the stored computer still answers.
 *
 * @returns Always true in the desktop window.
 */
export async function raggiungoServer(): Promise<boolean> {
  if (window.lume?.kind !== 'remote') return true
  const base = localStorage.getItem(CHIAVE)
  if (!base) return false
  return vivo(base)
}

/**
 * Stores the address of the computer and, in a browser, points `window.lume` to it.
 *
 * @param url Address that answered.
 */
export function ricordaServer(url: string): void {
  localStorage.setItem(CHIAVE, url)
  // ! Same address: keep the client, rebuilding it would lose its place among the events.
  if (window.lume?.kind === 'remote' && attuale?.base === url.replace(/\/$/, '')) return
  window.lume = createRemoteApi(url)
}
