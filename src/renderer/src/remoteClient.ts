import { NOMI_OPERAZIONI, OPERAZIONI, type NomeOperazione, type Operazione } from '../../shared/operazioni'
import type { ChatEvent, ChatStart, LumeApi, RemoteInfo } from '../../shared/types'

const PORTA = 8787
const CHIAVE = 'lume-server'
const CHIAVE_CODICE = 'lume-codice'
const FISSI = ['http://127.0.0.1:8787', 'http://localhost:8787', 'http://lume.local:8787']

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

export function leggiHashAccesso(): void {
  const match = location.hash.match(/(?:^#|[?&])accesso=([^&]+)/)
  if (!match) return
  const data = decodificaAccesso(decodeURIComponent(match[1]))
  if (data?.token) localStorage.setItem(CHIAVE_CODICE, data.token)
  if (data?.url) localStorage.setItem(CHIAVE, data.url)
  history.replaceState(null, '', location.pathname + location.search)
}

export function codiceSalvato(): string {
  return localStorage.getItem(CHIAVE_CODICE) || ''
}

leggiHashAccesso()

type Spazio = 'local' | 'loopback'

function spazioDi(url: string): Spazio {
  return /127\.0\.0\.1|localhost/.test(url) ? 'loopback' : 'local'
}

async function sonda(url: string): Promise<{ ok: boolean; codice: boolean }> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 700)
  try {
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

async function vivo(url: string): Promise<boolean> {
  const esito = await sonda(url)
  return esito.ok
}

export async function chiedeCodice(url: string): Promise<boolean> {
  const esito = await sonda(url)
  return esito.ok && esito.codice && !codiceSalvato()
}

function privato(ip: string): boolean {
  const parti = ip.split('.').map(Number)
  const a = parti[0]
  const b = parti[1]
  if (a === 10) return true
  if (a === 192 && b === 168) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  return false
}

function indirizziLocali(): Promise<string[]> {
  return new Promise((resolve) => {
    const trovati = new Set<string>()
    let chiuso = false
    const fine = () => {
      if (chiuso) return
      chiuso = true
      try {
        pc.close()
      } catch {
        /* già chiuso */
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

let inCorso: Promise<string | null> | null = null

export function cercaServer(): Promise<string | null> {
  if (inCorso) return inCorso
  inCorso = esegui().finally(() => {
    inCorso = null
  })
  return inCorso
}

/** Il giro leggero, che si può ripetere: solo gli indirizzi probabili, senza passare tutta la rete. */
export async function ripassaServer(): Promise<string | null> {
  // Una pagina servita da Fioca parla con il suo stesso indirizzo, anche su un'altra porta.
  if (location.protocol === 'http:' && (await vivo(location.origin))) return location.origin
  const salvato = localStorage.getItem(CHIAVE)
  return primaViva([...(salvato ? [salvato] : []), ...FISSI])
}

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

export function dimenticaServer(): void {
  if (window.lume?.kind !== 'remote') return
  localStorage.removeItem(CHIAVE)
  window.location.reload()
}

export async function permessoRete(): Promise<'granted' | 'prompt' | 'denied' | 'unknown'> {
  try {
    const stato = await navigator.permissions.query({ name: 'local-network' as PermissionName })
    if (stato.state === 'prompt' || stato.state === 'denied') return stato.state
    return 'granted'
  } catch {
    return 'unknown'
  }
}

/** Chi ascolta resta iscritto anche se il client viene ricreato con un altro indirizzo. */
const listeners = new Set<(event: ChatEvent) => void>()
let attuale: { base: string; ferma: () => void } | null = null

export function createRemoteApi(url: string): LumeApi {
  const base = url.replace(/\/$/, '')
  attuale?.ferma()
  let fermato = false
  let cursore: number | null = null
  let buco = false
  let giro: number | null = null
  let inGiro = false

  const manda = (event: ChatEvent) => listeners.forEach((fn) => fn(event))

  function programma(ritardo: number): void {
    if (giro !== null) window.clearTimeout(giro)
    giro = listeners.size && !fermato ? window.setTimeout(() => void segui(), ritardo) : null
  }

  attuale = {
    base,
    ferma: () => {
      fermato = true
      if (giro !== null) window.clearTimeout(giro)
      giro = null
    }
  }

  /** Segue le risposte del Mac, anche quelle partite da un altro dispositivo. */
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
      // Dopo un'interruzione, o se il Mac ha già buttato dei pezzi, si rilegge tutto lo stato.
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

  // Un telefono ripreso in mano ha saltato dei pezzi.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !listeners.size) return
    buco = true
    programma(0)
  })

  function conCodice(init?: RequestInit): RequestInit {
    const codice = codiceSalvato()
    if (!codice) return init || {}
    const headers = new Headers(init?.headers)
    headers.set('Authorization', `Bearer ${codice}`)
    return { ...init, headers }
  }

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

  /** Quello che il telefono fa a modo suo, invece di chiederlo al Mac. */
  const proprie: Omit<LumeApi, NomeOperazione> = {
    kind: 'remote',
    startChat: (request: ChatStart) => {
      void (async () => {
        try {
          const partita = await call<{ after?: number }>('/api/chat', { method: 'POST', body: JSON.stringify(request) })
          // Se non si stava ancora seguendo, si parte da dove comincia questa risposta.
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

export async function raggiungoServer(): Promise<boolean> {
  if (window.lume?.kind !== 'remote') return true
  const base = localStorage.getItem(CHIAVE)
  if (!base) return false
  return vivo(base)
}

export function ricordaServer(url: string): void {
  localStorage.setItem(CHIAVE, url)
  if (window.lume?.kind === 'remote' && attuale?.base === url.replace(/\/$/, '')) return
  window.lume = createRemoteApi(url)
}
