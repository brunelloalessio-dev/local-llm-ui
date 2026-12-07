import type { ChatEvent, ChatStart, LumeApi, RemoteInfo, Settings } from '../../shared/types'

type Credenziali = { url: string; token: string }

const CHIAVE = 'lume-accesso'

export function credenzialiSalvate(): Credenziali | null {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('accesso')
  if (hash) {
    const lette = decodifica(hash)
    if (lette) {
      localStorage.setItem(CHIAVE, JSON.stringify(lette))
      history.replaceState(null, '', window.location.pathname + window.location.search)
      return lette
    }
  }
  try {
    const parsed = JSON.parse(localStorage.getItem(CHIAVE) || '') as Partial<Credenziali>
    if (parsed.url && parsed.token) return { url: parsed.url.replace(/\/$/, ''), token: parsed.token }
  } catch {
    /* nessun accesso salvato */
  }
  return null
}

export function salvaCredenziali(url: string, token: string): void {
  localStorage.setItem(CHIAVE, JSON.stringify({ url: url.replace(/\/$/, ''), token: token.trim() }))
}

export function dimenticaCredenziali(messaggio: string): void {
  if (window.lume?.kind !== 'remote') return
  sessionStorage.setItem('lume-errore', messaggio)
  localStorage.removeItem(CHIAVE)
  window.location.reload()
}

export function erroreAccesso(): string {
  const testo = sessionStorage.getItem('lume-errore') || ''
  sessionStorage.removeItem('lume-errore')
  return testo
}

function decodifica(payload: string): Credenziali | null {
  try {
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
    const data = JSON.parse(atob(padded)) as Partial<Credenziali>
    if (!data.url || !data.token) return null
    return { url: data.url.replace(/\/$/, ''), token: data.token }
  } catch {
    return null
  }
}

export function createRemoteApi(credenziali: Credenziali): LumeApi {
  const base = credenziali.url.replace(/\/$/, '')
  const listeners = new Set<(event: ChatEvent) => void>()
  let stream: AbortController | null = null

  async function call<T>(path: string, init?: RequestInit): Promise<T> {
    let response: Response
    try {
      response = await fetch(`${base}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${credenziali.token}`,
          ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
          ...init?.headers
        }
      })
    } catch {
      throw new Error('Non raggiungo il Mac. Controlla che Lume sia aperto.')
    }
    if (response.status === 401) throw new Error('Il codice di accesso non è giusto.')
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
    createConversation: () => call('/api/conversations', { method: 'POST', body: '{}' }),
    renameConversation: (id, title) =>
      call('/api/conversations/rename', { method: 'POST', body: JSON.stringify({ id, title }) }),
    deleteConversation: (id) =>
      call('/api/conversations/delete', { method: 'POST', body: JSON.stringify({ id }) }),
    setActive: (id) => call('/api/conversations/active', { method: 'POST', body: JSON.stringify({ id }) }),
    patchConversation: (id, patch) =>
      call('/api/conversations/patch', { method: 'POST', body: JSON.stringify({ id, ...patch }) }),
    startChat: (request: ChatStart) => {
      stream?.abort()
      const controller = new AbortController()
      stream = controller
      const fallito = (message: string) => {
        if (controller.signal.aborted) return
        listeners.forEach((fn) =>
          fn({
            type: 'error',
            conversationId: request.conversationId,
            messageId: request.assistantId,
            message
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
          fallito(error instanceof Error ? error.message : 'Non raggiungo il Mac. Controlla che Lume sia aperto.')
          return
        }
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
            if (item.event.type === 'done' || item.event.type === 'error' || item.event.type === 'aborted') return
          }
        }
      })()
    },
    stopChat: () => {
      stream?.abort()
      void fetch(`${base}/api/chat/stop`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${credenziali.token}` }
      }).catch(() => undefined)
    },
    onChatEvent: (callback) => {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },
    onCommand: () => () => undefined,
    exportMarkdown: async (defaultName, content) => {
      const blob = new Blob([content.endsWith('\n') ? content : `${content}\n`], { type: 'text/markdown' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${(defaultName || 'risposta').replace(/[^\p{L}\p{N}\s._-]+/gu, '').trim().slice(0, 60) || 'risposta'}.md`
      link.click()
      URL.revokeObjectURL(url)
      return { ok: true }
    },
    pickPython: async () => window.prompt('Percorso di Python sul Mac') ,
    openExternal: async (url) => {
      if (url.startsWith('http://') || url.startsWith('https://')) window.open(url, '_blank', 'noopener')
    },
    remoteInfo: async (): Promise<RemoteInfo> => ({ role: 'client', lanLink: null, publicLink: null })
  }
  return api
}

export function installRemote(): void {
  if (window.lume) return
  const credenziali = credenzialiSalvate()
  if (!credenziali) return
  window.lume = createRemoteApi(credenziali)
}
