import type {
  ArchivioFile,
  ChatEvent,
  ChatStart,
  CompattaRisultato,
  ImportaRisultato,
  LumeApi,
  OllamaStatus,
  RemoteInfo,
  RewindResult,
  Settings
} from '../../shared/types'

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

async function esegui(): Promise<string | null> {
  // Una pagina servita da Lume parla con il suo stesso indirizzo, anche su un'altra porta.
  if (location.protocol === 'http:' && (await vivo(location.origin))) return location.origin
  const salvato = localStorage.getItem(CHIAVE)
  const primi = [...(salvato ? [salvato] : []), ...FISSI]
  const diretto = await primaViva(primi)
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

export function createRemoteApi(url: string): LumeApi {
  const base = url.replace(/\/$/, '')
  const listeners = new Set<(event: ChatEvent) => void>()
  let stream: AbortController | null = null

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
      throw new Error('Non raggiungo il Mac. Controlla che Lume sia aperto e che siate sulla stessa rete.')
    } finally {
      window.clearTimeout(scaduto)
    }
    if (response.status === 401) {
      localStorage.removeItem(CHIAVE_CODICE)
      window.location.reload()
      throw new Error('Serve il link dalle Impostazioni sul Mac.')
    }
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null
      throw new Error(body?.error || 'Il Mac ha risposto con un errore.')
    }
    return response.json() as Promise<T>
  }

  const api: LumeApi = {
    kind: 'remote',
    getState: () => call('/api/state'),
    saveSettings: (settings: Partial<Settings>) =>
      call('/api/settings', { method: 'POST', body: JSON.stringify(settings) }),
    ollamaStatus: () => call('/api/status'),
    unloadModel: (model) => call<OllamaStatus>('/api/unload', { method: 'POST', body: JSON.stringify({ model }) }),
    createConversation: () => call('/api/conversations', { method: 'POST', body: '{}' }),
    renameConversation: (id, title) =>
      call('/api/conversations/rename', { method: 'POST', body: JSON.stringify({ id, title }) }),
    deleteConversation: (id) =>
      call('/api/conversations/delete', { method: 'POST', body: JSON.stringify({ id }) }),
    fissaConversazione: (id, fissata) =>
      call('/api/conversations/fissa', { method: 'POST', body: JSON.stringify({ id, fissata }) }),
    rewindLastTurn: (id) =>
      call<RewindResult>('/api/conversations/rewind', { method: 'POST', body: JSON.stringify({ id }) }),
    compattaChat: (id) =>
      call<CompattaRisultato>(
        '/api/conversations/compatta',
        { method: 'POST', body: JSON.stringify({ id }) },
        120_000
      ),
    decidiMemoria: (conversationId, messageId, tieni) =>
      call('/api/conversations/memoria', {
        method: 'POST',
        body: JSON.stringify({ conversationId, messageId, tieni })
      }),
    setActive: (id) => call('/api/conversations/active', { method: 'POST', body: JSON.stringify({ id }) }),
    patchConversation: (id, patch) =>
      call('/api/conversations/patch', { method: 'POST', body: JSON.stringify({ id, ...patch }) }),
    startChat: (request: ChatStart) => {
      stream?.abort()
      const controller = new AbortController()
      stream = controller
      const fallito = (message: string, perso = false) => {
        if (controller.signal.aborted) return
        listeners.forEach((fn) =>
          fn({
            type: 'error',
            conversationId: request.conversationId,
            messageId: request.assistantId,
            message,
            perso
          })
        )
      }
      void (async () => {
        let after = 0
        try {
          const started = await call<{ after?: number }>('/api/chat', {
            method: 'POST',
            body: JSON.stringify(request)
          })
          after = started.after ?? 0
        } catch (error) {
          fallito(error instanceof Error ? error.message : 'Non raggiungo il Mac.', true)
          return
        }
        let rispostaAlle = 0
        while (!controller.signal.aborted) {
          await new Promise((resolve) => setTimeout(resolve, 400))
          if (controller.signal.aborted) return
          let batch: { items?: { n: number; event: ChatEvent }[] }
          try {
            batch = await call(`/api/chat/poll?after=${after}`)
          } catch (error) {
            fallito(error instanceof Error ? error.message : 'La connessione si è interrotta.')
            return
          }
          for (const item of batch.items || []) {
            after = item.n
            listeners.forEach((fn) => fn(item.event))
            if (item.event.type === 'error' || item.event.type === 'aborted' || item.event.type === 'coda') return
            if (item.event.type === 'done') rispostaAlle = Date.now()
          }
          if (rispostaAlle && Date.now() - rispostaAlle > 90_000) return
        }
      })()
    },
    stopChat: () => {
      stream?.abort()
      const richiesto = conCodice({ method: 'POST' })
      void fetch(`${base}/api/chat/stop`, {
        ...richiesto,
        targetAddressSpace: spazioDi(base)
      } as RequestInit).catch(() => undefined)
    },
    onChatEvent: (callback) => {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },
    onCommand: () => () => undefined,
    leggiArchivio: () => call<ArchivioFile>('/api/archivio'),
    salvaFile: async (defaultName, content) => {
      const nome = `${(defaultName || 'lume-archivio').replace(/[^\p{L}\p{N}\s._-]+/gu, '').trim().slice(0, 60) || 'lume-archivio'}.json`.replace(/\.json\.json$/, '.json')
      const file = new File([content.endsWith('\n') ? content : `${content}\n`], nome, { type: 'application/json' })
      const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean }
      if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: 'Copia di Lume' })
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
    importaArchivio: (file) =>
      call<ImportaRisultato>('/api/archivio', { method: 'POST', body: JSON.stringify(file) }),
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
    pickPython: async () => window.prompt('Percorso di Python sul Mac'),
    apriQuaderno: (id) =>
      call<{ ok: boolean; errore?: string }>('/api/quaderni/apri', { method: 'POST', body: JSON.stringify({ id }) }),
    openExternal: async (url) => {
      if (url.startsWith('http://') || url.startsWith('https://')) window.open(url, '_blank', 'noopener')
    },
    remoteInfo: async (): Promise<RemoteInfo> => ({ role: 'client', lanLink: null, publicLink: null })
  }
  return api
}

export async function raggiungoServer(): Promise<boolean> {
  if (window.lume?.kind !== 'remote') return true
  const base = localStorage.getItem(CHIAVE)
  if (!base) return false
  return vivo(base)
}

export function ricordaServer(url: string): void {
  localStorage.setItem(CHIAVE, url)
  window.lume = createRemoteApi(url)
}
