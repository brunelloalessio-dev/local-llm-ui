import type { SceltaLingua } from './lingue/index'
import type { Automazione } from './automazioni'
import type { EsitoDigest } from './digest'

export type Mode = 'chat' | 'digest' | 'recap' | 'analisi'

export const MODES: { id: Mode; label: string }[] = [
  { id: 'chat', label: 'Chat' },
  { id: 'digest', label: 'Digest notizie' },
  { id: 'recap', label: 'Recap' },
  { id: 'analisi', label: 'Analisi' }
]

/** Un progetto, cioè una cartella di chat con le sue istruzioni. Il primo, base, vale per le chat fuori dai progetti. */
export type Quaderno = {
  id: string
  nome: string
  /** Fino a 20.000 caratteri. Fatti da ricordare. Vale per le chat nate con questo quaderno. */
  nota: string
  /** Fino a 8.000 caratteri. Le istruzioni: come rispondere, distinte dalla nota. */
  consegna?: string
  /** Fino a 2.000 caratteri. Siti o feed, uno per riga: il digest li legge prima. */
  fonti?: string
}

export type Documento = {
  nome: string
  testo: string
  tagliato?: boolean
}

export type Provider = 'ollama' | 'openai'

export type Settings = {
  ollamaUrl: string
  defaultModel: string
  numCtx: number
  temperature: number
  pythonPath: string
  maxResults: number
  think: boolean
  /** Fioca si apre da sola quando si accende il computer. */
  apriAllAvvio: boolean
  /** Spento: la porta 8787 è sulla rete di casa. Acceso: solo questo Mac. */
  soloMac: boolean
  /** Spento: gli altri dispositivi entrano senza codice. Acceso: serve il link dal Mac. */
  richiediCodice: boolean
  /** ollama è l'API nativa. openai è un server /v1 (LM Studio, llama.cpp, vLLM, OpenAI, OpenRouter). */
  provider: Provider
  /** Base del server OpenAI, di solito con /v1. Vuoto finché il provider è Ollama. */
  openaiBaseUrl: string
  /** Chiave del server OpenAI. Vuota per LM Studio in locale. Non esce verso il telefono. */
  apiKey: string
  /** 0 tiene tutte le chat. Altrimenti, all'avvio si tolgono quelle più vecchie. */
  retentionDays: number
  /** Ora (HH:MM) dell'automazione del digest, se è accesa. Vuoto: spento. Segue `automazioni`. */
  digestOra: string
  /** Nota del quaderno attivo. Resta allineata a quel quaderno. */
  nota: string
  quaderni: Quaderno[]
  /** Quaderno delle chat nuove. */
  quadernoId: string
  /** Lingua dell'interfaccia. `auto` segue il dispositivo. */
  lingua: SceltaLingua
}

export type ToolTrace = {
  id: string
  name: 'web_search' | 'fetch_page' | 'calcola'
  label: string
  detail: string
  sources?: { title: string; url: string }[]
}

/** Una risposta già sostituita da Rifai. Se ne tengono due, più quella in chat. */
export type Versione = {
  content: string
  thinking?: string
  traces?: ToolTrace[]
  ragionato?: number
  error?: string
}

export type UiMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  /** JPEG o PNG in data URL, già ridotto. */
  image?: string
  /** Testo estratto da un PDF o da un file di testo, solo su questo messaggio. */
  documento?: Documento
  /** Fino a due documenti, sullo stesso messaggio. Il primo è anche in documento. */
  documenti?: Documento[]
  thinking?: string
  traces?: ToolTrace[]
  /** Secondi passati a ragionare, per la riga sopra la risposta. */
  ragionato?: number
  error?: string
  /** Tre continuazioni possibili, sull'ultima risposta. */
  seguiti?: string[]
  memoria?: { righe: string[]; stato: 'proposta' | 'tenuta' | 'scartata' }
  /** Risposte precedenti dello stesso turno, le più recenti in fondo. */
  versioni?: Versione[]
}

export type OllamaToolCall = {
  id?: string
  function: {
    name: string
    arguments: Record<string, unknown>
  }
}

export type OllamaMessage = {
  role: 'user' | 'assistant' | 'tool'
  content: string
  thinking?: string
  tool_calls?: OllamaToolCall[]
  tool_name?: string
  /** Base64 senza prefisso, solo sull'ultimo messaggio che ha una foto. */
  images?: string[]
  /** Messaggio interno (sollecito): va al modello, non in chat. */
  hidden?: boolean
  /** Quando è stato scritto (HH:MM). Va al modello in coda al messaggio. */
  ora?: string
}

export type Conversation = {
  id: string
  title: string
  mode: Mode
  model: string
  webSearch: boolean
  createdAt: number
  updatedAt: number
  /** Quaderno da cui è nata. La sua nota resta su questa chat. */
  quadernoId?: string
  /** Resta in cima allo storico e non scade con i giorni. Al massimo due. */
  fissata?: boolean
  /** Il modello ha solo un riassunto: i messaggi in chat restano visibili. */
  contestoCompatto?: boolean
  /** Token occupati dopo l'ultima risposta, contati da Ollama. */
  contestoToken?: number
  /** Digest preparato da solo: il giorno (AAAA-MM-GG) a cui si riferisce. */
  digestDel?: string
  messages: UiMessage[]
  transcript: OllamaMessage[]
}

/** La risposta che il Mac sta scrivendo, se ce n'è una. */
export type InCorso = { conversationId: string; messageId: string }

export type PersistedState = {
  settings: Settings
  conversations: Conversation[]
  activeId: string | null
  /** Richieste che partono da sole. Se in dati.json il campo manca, nasce dal digest del mattino. */
  automazioni?: Automazione[]
  /** L'ultimo digest delle versioni fino alla 1.11: serve solo al passaggio alle automazioni. */
  digest?: EsitoDigest
  /** Dati nati adesso, e alle domande del primo avvio non si è ancora risposto. */
  daScegliere?: boolean
  /** Solo nelle fotografie mandate allo schermo: su disco non c'è. */
  inCorso?: InCorso | null
}

export type OllamaStatus = {
  online: boolean
  models: string[]
  loaded: string[]
  error?: string
  /** false per un server OpenAI: il modello non sta in memoria sul Mac. */
  gestisceMemoria?: boolean
  /** I modelli che Ollama fa girare altrove, anche se è installato qui (Ollama Cloud). */
  remoti?: string[]
}

export type ChatStart = {
  conversationId: string
  userId: string
  assistantId: string
  text: string
  /** Data URL della foto, se l'utente ne ha allegata una. */
  image?: string
  documento?: Documento
  /** Fino a due. Se c'è, sostituisce documento. */
  documenti?: Documento[]
  /** Risposte già fatte su questo turno, da tenere quando si rifà. */
  versioni?: Versione[]
  mode: Mode
  model: string
  webSearch: boolean
}

export type ChatEvent =
  /** Una risposta è partita, da questo o da un altro dispositivo. */
  | { type: 'inizio'; conversation: Conversation; messageId: string }
  /** Solo lato schermo: si sono persi degli eventi, va riletto lo stato. */
  | { type: 'risincronizza' }
  /** Un dispositivo ha cambiato chat o impostazioni: si rilegge, senza toccare la risposta in corso. */
  | { type: 'cambiato' }
  /** `da` e `indice` dicono dove va il pezzo: vedi shared/pezzi.ts. */
  | { type: 'thinking'; conversationId: string; messageId: string; delta: string; da?: number }
  | { type: 'token'; conversationId: string; messageId: string; delta: string; da?: number }
  | { type: 'trace'; conversationId: string; messageId: string; trace: ToolTrace; indice?: number }
  | { type: 'activity'; conversationId: string; text: string }
  | { type: 'done'; conversation: Conversation }
  | { type: 'coda'; conversationId: string; messageId: string; seguiti: string[]; memoria: string[]; titolo?: string }
  | {
      type: 'error'
      conversationId: string
      messageId: string
      message: string
      conversation?: Conversation
      /** Il messaggio non è partito: si può rimandare quando il Mac risponde. */
      perso?: boolean
      /** Il Mac sta già scrivendo un'altra risposta: il messaggio torna nel riquadro. */
      occupato?: boolean
    }
  | { type: 'aborted'; conversation: Conversation }

export type ExportResult = { ok: boolean; path?: string; canceled?: boolean }

export type RewindResult = {
  text: string | null
  image: string | null
  documento: Documento | null
  documenti: Documento[]
  state: PersistedState
}

export type ArchivioFile = {
  lume: 1
  esportato: number
  quaderni: Quaderno[]
  quadernoId: string
  conversations: Conversation[]
}

export type ImportaRisultato = {
  ok: boolean
  errore?: string
  /** Chat della copia che non si leggono. */
  scartate?: number
  /** Chat più vecchie dei giorni di conservazione, quindi non tornate. */
  scadute?: number
  state: PersistedState
}

export type CompattaRisultato = {
  ok: boolean
  errore?: string
  state: PersistedState
}

export type AutomazioneRisultato = {
  ok: boolean
  errore?: string
  /** La chat in cui sta scrivendo, dopo «Prova ora». */
  chatId?: string
  state: PersistedState
}

export const DEFAULT_MODEL = 'gemma4:26b-a4b-it-qat'

export const LIMITS = {
  maxRounds: 8,
  maxResultsCap: 8,
  numCtxMin: 1024,
  numCtxMax: 131072
}

/** Quello che il menu e le notifiche chiedono alla finestra. `apri:` è seguito dall'id di una chat. */
export type Comando = 'new-chat' | 'settings' | `apri:${string}`

export type LumeApi = {
  getState: () => Promise<PersistedState>
  saveSettings: (settings: Partial<Settings>) => Promise<PersistedState>
  ollamaStatus: () => Promise<OllamaStatus>
  unloadModel: (model: string) => Promise<OllamaStatus>
  createConversation: (quadernoId?: string) => Promise<PersistedState>
  renameConversation: (id: string, title: string) => Promise<PersistedState>
  deleteConversation: (id: string) => Promise<PersistedState>
  /** Rimette una chat eliminata da quando Fioca è aperto. */
  ripristinaConversazione: (id: string) => Promise<PersistedState>
  fissaConversazione: (id: string, fissata: boolean) => Promise<PersistedState>
  rewindLastTurn: (id: string) => Promise<RewindResult>
  compattaChat: (id: string) => Promise<CompattaRisultato>
  decidiMemoria: (conversationId: string, messageId: string, tieni: boolean) => Promise<PersistedState>
  setActive: (id: string) => Promise<PersistedState>
  patchConversation: (
    id: string,
    patch: { mode?: Mode; model?: string; webSearch?: boolean; quadernoId?: string }
  ) => Promise<PersistedState>
  startChat: (request: ChatStart) => void
  stopChat: () => void
  onChatEvent: (callback: (event: ChatEvent) => void) => () => void
  onCommand: (callback: (command: Comando) => void) => () => void
  exportMarkdown: (defaultName: string, content: string) => Promise<ExportResult>
  leggiArchivio: () => Promise<ArchivioFile>
  salvaFile: (defaultName: string, content: string) => Promise<ExportResult>
  importaArchivio: (file: unknown) => Promise<ImportaRisultato>
  pickPython: () => Promise<string | null>
  apriQuaderno: (id: string) => Promise<{ ok: boolean; errore?: string }>
  /** Crea o cambia: senza id è nuova. Da un altro dispositivo solo con il codice acceso. */
  salvaAutomazione: (automazione: Partial<Automazione>) => Promise<AutomazioneRisultato>
  eliminaAutomazione: (id: string) => Promise<AutomazioneRisultato>
  /** «Prova ora»: parte subito, in una chat nuova. */
  provaAutomazione: (id: string) => Promise<AutomazioneRisultato>
  openExternal: (url: string) => Promise<void>
  kind?: 'remote'
  remoteInfo?: () => Promise<RemoteInfo>
  /** Solo nella finestra del computer: scarica e installa, non si chiede da fuori. */
  preparazione?: PreparazioneApi
  /**
   * Solo nella finestra del computer: legge i file scritti nel messaggio, dopo il permesso.
   * `modello` è quello della chat: se va online, il permesso lo dice.
   */
  guardaPercorsi?: (testo: string, gia: GiaAllegati, modello: string) => Promise<FileGuardati>
}

export type GiaAllegati = { documenti: string[]; foto: boolean }

export type FileGuardati =
  | { esito: 'niente' | 'annulla' }
  | { esito: 'errore'; errore: string }
  | { esito: 'letti'; elementi: { nome: string; mime: string; dati: Uint8Array }[] }

export type RemoteInfo = {
  role: 'host' | 'client'
  lanLink: string | null
  /** Perché il server per gli altri dispositivi non è partito. */
  errore?: string | null
  /** Gli indirizzi da aprire sul telefono, senza il codice. */
  indirizzo?: string | null
  nome?: string | null
  /** Un altro dispositivo si è collegato da quando Fioca è aperta. */
  visto?: boolean
}

export type ModelloConsigliato = { nome: string; peso: string; numCtx: number }

export type Scaricamento = { nome: string; fatto: number; totale: number; errore?: string; finito?: boolean }

export type Ricerca = { stato: 'pronta' | 'da-preparare' | 'manca-python'; inCorso?: boolean; errore?: string }

/** Quello che serve per partire, come sta adesso. */
export type Preparazione = {
  memoriaGb: number
  videoGb: number | null
  consigliato: ModelloConsigliato
  status: OllamaStatus
  modello: string
  scaricamento: Scaricamento | null
  ricerca: Ricerca
  dispositivoVisto: boolean
}

export type EsitoProva = { ok: boolean; secondi: number; testo?: string; errore?: string }

export type PreparazioneApi = {
  /** Con ricontrolla si riguarda anche Python, che costa qualche secondo. */
  stato: (ricontrolla?: boolean) => Promise<Preparazione>
  scarica: (nome: string) => Promise<void>
  ferma: () => Promise<void>
  usa: (nome: string) => Promise<void>
  prova: () => Promise<EsitoProva>
  preparaRicerca: () => Promise<Ricerca>
  /** Vero se è la prima volta: allora vanno fatte le due domande. */
  primaVolta: () => Promise<boolean>
  sceltaFatta: () => Promise<void>
}
