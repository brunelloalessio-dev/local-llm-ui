import type { SceltaLingua } from './lingue/index'
import type { QuickShortcut } from './quickShortcut'
import type { TimerOnMessage } from './timer'
import type { CodeOnMessage } from './codeRun'
import type { PatchOnMessage } from './patch'
import type { RevisionOnMessage } from './revision'
import type { CardApi } from './cardApi'
import type { Automation } from './automations'
import type { SavedPrompt } from './prompts'
import type { ProposalOnMessage } from './automationProposal'
import type { EventOnMessage } from './calendarEvent'
import type { McpApi, McpAsk } from './mcp'
import type { ReplyPlan } from './plan'
import type { RunOutcome } from './digest'
import type { FoundServer } from './localServers'
import type { ErrorEntry } from './errorLog'
import type { HealthReport } from './health'
import type { UsageSummary } from './usageStats'
import type { ChatTag } from './chatTag'
import type { NoteChange } from './noteCleanup'

/** What the chat is for: it changes the instructions given to the model. */
export type Mode = 'chat' | 'digest' | 'recap' | 'analisi'

/** The modes with their labels, in menu order. */
export const MODES: { id: Mode; label: string }[] = [
  { id: 'chat', label: 'Chat' },
  { id: 'digest', label: 'Digest notizie' },
  { id: 'recap', label: 'Recap' },
  { id: 'analisi', label: 'Analisi' }
]

/** A project: a folder of chats with its own instructions. The first, base one covers chats outside projects. */
export type Notebook = {
  id: string
  nome: string
  /** Up to 20,000 characters. Facts to remember. Applies to chats born in this project. */
  nota: string
  /** Up to 8,000 characters. The instructions: how to answer, separate from the note. */
  consegna?: string
  /** Up to 2,000 characters. Sites or feeds, one per line: the digest reads them first. */
  fonti?: string
  /** Id of a procedure that starts the first message of every chat in this project. */
  procedureId?: string
}

/** An attached document, already reduced to text; `tagliato` says it was cut. */
export type Attachment = {
  nome: string
  testo: string
  tagliato?: boolean
}

/** The kind of model server. */
type Provider = 'ollama' | 'openai'

/** The settings. ! Field names are stored on disk, and each needs its row in `CHECKS` (requests.ts). */
export type Settings = {
  ollamaUrl: string
  defaultModel: string
  numCtx: number
  temperature: number
  /**
   * How long Ollama keeps the model loaded after a request: `5m`, `30m` or `forever`.
   * `30m` is what the requests already used. It does not change `numCtx`.
   */
  modelStay: '5m' | '30m' | 'forever'
  pythonPath: string
  maxResults: number
  /** With Web on, the model searches again with other words and reads more pages before answering. */
  deepSearch: boolean
  think: boolean
  /** The model writes the plan first, and starts only after a yes. */
  planFirst: boolean
  /** Fioca opens by itself when the computer is switched on. */
  apriAllAvvio: boolean
  /** The keys that open the small window: one of a few fixed choices, or off. Only on this computer. */
  quickShortcut: QuickShortcut
  /** The model may read the Mac's Calendar. Off to begin with; only on this computer, and never with an online model. */
  calendarOn: boolean
  /** The model may propose events for the Calendar; each one needs a click on a card. Needs `calendarOn`. Off to begin with, only on this computer. */
  calendarWriteOn: boolean
  /** The model may propose small Python scripts; each one runs only after a click on a card. Off to begin with, only on this computer, never with an online model. */
  codeRunOn: boolean
  /** The model may propose changes to the files named in the message; each needs a click on a card. Off to begin with, only on this computer. */
  filesWriteOn: boolean
  /** The model may read the reminders still to do in the Reminders app. Off to begin with, only on this computer, never with an online model. */
  remindersOn: boolean
  /** Off: port 8787 is on the home network. On: only this computer. */
  soloMac: boolean
  /** Off: other devices get in without a code. On: the link from the computer is needed. */
  richiediCodice: boolean
  /** ollama is the native API. openai is a /v1 server (LM Studio, llama.cpp, vLLM, OpenAI, OpenRouter). */
  provider: Provider
  /** Base of the OpenAI server, usually with /v1. Empty while the provider is Ollama. */
  openaiBaseUrl: string
  /** Key of the OpenAI server. Empty for a local LM Studio. ! It never goes out to the phone. */
  apiKey: string
  /**
   * Private calendar address (https, or webcal which is stored as https). Empty: not set.
   * ! It never goes out to the phone. On a Mac the Calendar app is used instead.
   */
  calendarUrl: string
  /** Telegram bot switch. Off by default. ! Only on this computer: the messages pass through Telegram's servers. */
  telegramOn: boolean
  /** Token of the Telegram bot. ! A secret like the API key: it never goes out to the phone. */
  telegramToken: string
  /** Telegram ids allowed to write to the bot, separated by commas. Anyone else is ignored. */
  telegramUsers: string
  /** 0 keeps every chat. Otherwise the older ones are removed at start. */
  retentionDays: number
  /** Folder for the weekly copy of the chats. Empty: off. ! Only on this computer; it never goes out to the phone. */
  autoCopyFolder: string
  /** Time (HH:MM) of the digest automation, if it is on. Empty: off. Follows `automazioni`. */
  digestOra: string
  /** Note of the active project. Kept in step with that project. */
  nota: string
  quaderni: Notebook[]
  /** Project of new chats. */
  quadernoId: string
  /** Interface language. `auto` follows the device. */
  lingua: SceltaLingua
  /**
   * When the monthly tidy of the base note was last offered, in milliseconds.
   * Missing: never offered. A note that has just grown long enough is stamped, so it waits a month.
   */
  noteTidyAt?: number
}

/** One tool step shown above an answer: a search, a page read or a calculation. */
export type ToolTrace = {
  id: string
  /** `mcp` is a function of an external program. */
  name: 'web_search' | 'fetch_page' | 'calcola' | 'leggi_calendario' | 'leggi_promemoria' | 'mcp' | 'delega'
  label: string
  detail: string
  sources?: { title: string; url: string }[]
  /** The search or the reading did not work. Older chats do not have it: see `workSummary`. */
  failed?: boolean
}

/** An answer already replaced by redo. Two are kept, plus the one in the chat. */
export type ReplyVersion = {
  content: string
  thinking?: string
  traces?: ToolTrace[]
  plan?: ReplyPlan
  ragionato?: number
  error?: string
  /** Model that wrote it. */
  modello?: string
}

/** A message as shown on screen. */
export type UiMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  /** JPEG or PNG as a data URL, already shrunk. The first of `images`, kept for chats saved earlier. */
  image?: string
  /** Up to four photos on the same message. */
  images?: string[]
  /** Text extracted from a PDF or a text file, on this message only. */
  documento?: Attachment
  /** Up to four documents on the same message. The first is also in `documento`. */
  documenti?: Attachment[]
  thinking?: string
  traces?: ToolTrace[]
  /** Steps the model wrote for this answer, ticked while it worked. */
  plan?: ReplyPlan
  /** Seconds spent reasoning, for the line above the answer. */
  ragionato?: number
  error?: string
  /** The answer was cut short and can be carried on: by Stop, or by the limit of rounds. */
  paused?: 'stopped' | 'limit'
  /** Three possible follow-ups, on the last answer. */
  seguiti?: string[]
  /** Facts proposed for memory, and what was decided about them. */
  memoria?: {
    righe: string[]
    /** Lines to rewrite and lines to take away, when the model proposed more than new notes. */
    change?: { from: string; to: string }[]
    remove?: string[]
    stato: 'proposta' | 'tenuta' | 'scartata'
  }
  /** An automation the model proposed in this answer, and what was decided. */
  automazione?: ProposalOnMessage
  /** An event the model proposed for the Calendar in this answer, and what was decided. */
  calendarEvent?: EventOnMessage
  /** A timer the model set in this answer. */
  timer?: TimerOnMessage
  /** A script the model proposed to run in this answer, and what came out. */
  codeRun?: CodeOnMessage
  /** Changes to files the model proposed in this answer, and what was decided. */
  patch?: PatchOnMessage
  /** A revised text the model proposed in this answer, and what was decided for each change. */
  revision?: RevisionOnMessage
  /** A call to an external program waiting for a yes, while the answer is being written. */
  toolAsk?: McpAsk
  /** Earlier answers to the same turn, most recent last. */
  versioni?: ReplyVersion[]
  /** Model that wrote the answer. */
  modello?: string
  /** What the person thought of this answer; kept only on this computer, never sent anywhere. */
  feedback?: 'good' | 'bad'
  /** The procedure the user chose with this message (user messages only). */
  procedure?: { id: string; nome: string }
}

/** A tool call as the model asks for it, in Ollama's format. */
export type OllamaToolCall = {
  id?: string
  function: {
    name: string
    arguments: Record<string, unknown>
  }
}

/** A turn as sent to the model: the `transcript`, as opposed to what is on screen. */
export type OllamaMessage = {
  role: 'user' | 'assistant' | 'tool'
  content: string
  thinking?: string
  tool_calls?: OllamaToolCall[]
  tool_name?: string
  /** Base64 without prefix, only on the last message that has a photo. */
  images?: string[]
  /** Internal message (a nudge): it goes to the model, not into the chat. */
  hidden?: boolean
  /** When it was written (HH:MM). It goes to the model at the end of the message. */
  ora?: string
}

/** A saved chat. `messages` is what is shown, `transcript` what the model receives. */
export type Conversation = {
  id: string
  title: string
  mode: Mode
  model: string
  webSearch: boolean
  createdAt: number
  updatedAt: number
  /** Project it was born in. That project's note stays on this chat. */
  quadernoId?: string
  /** Stays at the top of the history and does not expire. At most two. */
  fissata?: boolean
  /** A coloured dot next to the title, to find the chat at a glance. */
  tag?: ChatTag
  /** The model only has a summary: the messages stay visible in the chat. */
  contestoCompatto?: boolean
  /** Tokens used after the last answer, as counted by Ollama. */
  contestoToken?: number
  /** Digest prepared on its own: the day (YYYY-MM-DD) it refers to. */
  digestDel?: string
  /** Written by an automation. */
  automatic?: boolean
  /** Which automation wrote it, so the next run can compare with this answer. */
  automationId?: string
  /** The Telegram id this chat answers, when it was written through the bot. */
  telegramId?: string
  /** External functions this chat may use without asking, as `programId:function`. */
  allowedTools?: string[]
  /** When the expiry warning started, for the chat as it was at `updatedAt`. */
  expiryNoticed?: { since: number; updatedAt: number }
  messages: UiMessage[]
  transcript: OllamaMessage[]
}

/** The answer the computer is writing, if any. */
export type InProgress = { conversationId: string; messageId: string }

/** The whole state: what is saved on disk and what the screens receive. */
export type PersistedState = {
  settings: Settings
  conversations: Conversation[]
  activeId: string | null
  /** Requests that start on their own. If missing in dati.json, it is born from the morning digest. */
  automazioni?: Automation[]
  /** The user's library of prompts. Missing: none saved. */
  prompts?: SavedPrompt[]
  /** Last digest of versions up to 1.11: only needed to move to automations. */
  digest?: RunOutcome
  /** Data created just now, and the first-start questions are still unanswered. */
  daScegliere?: boolean
  /** Only in the snapshots sent to a screen: it is not on disk. */
  inCorso?: InProgress | null
}

/** How the model server is doing. */
export type OllamaStatus = {
  online: boolean
  models: string[]
  loaded: string[]
  error?: string
  /** false for an OpenAI server: the model is not held in memory on the computer. */
  gestisceMemoria?: boolean
  /** Models Ollama runs elsewhere, even if installed here (Ollama Cloud). */
  remoti?: string[]
}

/** The request that starts an answer. */
export type ChatStart = {
  conversationId: string
  userId: string
  assistantId: string
  text: string
  /** Data URL of the photo, if the user attached one. Older pages send only this. */
  image?: string
  /** Up to four photos. When present it replaces `image`. */
  images?: string[]
  documento?: Attachment
  /** Up to four. When present it replaces `documento`. */
  documenti?: Attachment[]
  /** Answers already given to this turn, to keep when redoing. */
  versioni?: ReplyVersion[]
  /** Asks to redo the answer shorter, simpler or in another language. */
  rewrite?: Rewrite
  /** Id of a saved procedure to follow in this answer; the computer reads its instructions. */
  procedureId?: string
  /** Nobody is in front of the answer to say yes: the plan switch does not apply. */
  unattended?: boolean
  /** Written through the Telegram bot: nothing is read from this computer (Calendar, Reminders). Set only here, never by a request from the network. */
  telegram?: boolean
  mode: Mode
  model: string
  webSearch: boolean
}

/** A request to rewrite the last answer. The model gets `previous` along with the instruction. */
export type Rewrite = {
  kind: 'shorter' | 'simpler' | 'translate'
  /** One of `TRANSLATE_TARGETS`, only for `translate`. */
  language?: string
  /** The answer being rewritten. */
  previous: string
}

/** What the computer tells the screens while chats change. */
export type ChatEvent =
  /** An answer has started, from this device or another. */
  | { type: 'inizio'; conversation: Conversation; messageId: string }
  /** Screen side only: events were lost, the state must be read again. */
  | { type: 'risincronizza' }
  /** A device changed chats or settings: reread, without touching the answer in progress. */
  | { type: 'cambiato' }
  /** `da` and `indice` say where the piece goes: see shared/streamChunks.ts. */
  | { type: 'thinking'; conversationId: string; messageId: string; delta: string; da?: number }
  | { type: 'token'; conversationId: string; messageId: string; delta: string; da?: number }
  | { type: 'trace'; conversationId: string; messageId: string; trace: ToolTrace; indice?: number }
  | { type: 'activity'; conversationId: string; text: string }
  | { type: 'plan'; conversationId: string; messageId: string; plan: ReplyPlan }
  /** A call waits for a yes; without `ask`, it no longer does. */
  | { type: 'ask'; conversationId: string; messageId: string; ask?: McpAsk }
  /** Web was switched off for the chat while its answer goes on. */
  | { type: 'webOff'; conversationId: string }
  | { type: 'done'; conversation: Conversation }
  | { type: 'coda'; conversationId: string; messageId: string; seguiti: string[]; memoria: string[]; titolo?: string }
  | {
      type: 'error'
      conversationId: string
      messageId: string
      message: string
      conversation?: Conversation
      /** The message did not leave: it can be sent again when the computer answers. */
      perso?: boolean
      /** The computer is already writing another answer: the message goes back to the box. */
      occupato?: boolean
    }
  | { type: 'aborted'; conversation: Conversation }

/** Result of saving a file. */
export type ExportResult = { ok: boolean; path?: string; canceled?: boolean }

/** Result of one question from a shortcut: the answer, or why there is none. */
export type AskResult = { ok: true; answer: string; chatId: string } | { ok: false; errore: string; chatId?: string }

/** The last turn taken back, so it can be redone or edited. */
type RewindResult = {
  text: string | null
  image: string | null
  images: string[]
  documento: Attachment | null
  documenti: Attachment[]
  /** The procedure the message had, to put it back when the message is changed or retried. */
  procedure?: { id: string; nome: string }
  state: PersistedState
}

/** How the weekly copy of the chats is doing. */
export type AutoCopyStatus = {
  /** Time of the newest copy in the folder, or null if there is none (or no folder). */
  last: number | null
  /** Why the last attempt failed: the folder is gone, or it cannot be written. */
  error: '' | 'missing' | 'write'
}

/** A backup file. ! `lume: 1` marks the format and must stay. */
export type BackupFile = {
  lume: 1
  esportato: number
  quaderni: Notebook[]
  quadernoId: string
  conversations: Conversation[]
}

/** Result of restoring a backup. */
export type ImportResult = {
  ok: boolean
  errore?: string
  /** Chats of the backup that cannot be read. */
  scartate?: number
  /** Chats older than the retention days, so not brought back. */
  scadute?: number
  state: PersistedState
}

/** The changes the model suggests to the note, or why there are none. */
export type NoteCleanupResult = { ok: true; changes: NoteChange[] } | { ok: false; errore: string }

/** Result of compacting a chat. */
type CompactResult = PromptResult

/** Result of an operation on the library of prompts. */
export type PromptResult = {
  ok: boolean
  errore?: string
  state: PersistedState
}

/** Result of an operation on an automation. */
export type AutomationResult = {
  ok: boolean
  errore?: string
  /** The chat it is writing in, after trying it now. */
  chatId?: string
  state: PersistedState
}

/** Model proposed before the user picks one. */
export const DEFAULT_MODEL = 'gemma4:26b-a4b-it-qat'

/** Bounds for the tool rounds, search results and context size. */
export const LIMITS = {
  maxRounds: 8,
  maxResultsCap: 8,
  numCtxMin: 1024,
  numCtxMax: 131072
}

/** What the menu and notifications ask of the window. `apri:` is followed by a chat id. */
export type Command = 'new-chat' | 'settings' | 'quick-reset' | `apri:${string}` | `ask:${string}`

/**
 * Everything the interface can ask of the computer (`window.lume`).
 * ! The same names are used over the network: see operations.ts.
 */
export type LumeApi = CardApi & {
  getState: () => Promise<PersistedState>
  saveSettings: (settings: Partial<Settings>) => Promise<PersistedState>
  ollamaStatus: () => Promise<OllamaStatus>
  unloadModel: (model: string) => Promise<OllamaStatus>
  createConversation: (quadernoId?: string) => Promise<PersistedState>
  renameConversation: (id: string, title: string) => Promise<PersistedState>
  deleteConversation: (id: string) => Promise<PersistedState>
  /** Brings back a chat deleted since Fioca was opened. */
  ripristinaConversazione: (id: string) => Promise<PersistedState>
  fissaConversazione: (id: string, pinned: boolean) => Promise<PersistedState>
  /** Copies the chat up to one answer into a new open chat. */
  diramaChat: (id: string, messageId: string) => Promise<PersistedState>
  rewindLastTurn: (id: string) => Promise<RewindResult>
  compattaChat: (id: string) => Promise<CompactResult>
  /** Answers the card of a proposed automation: create it, drop it or open it in the automations. */
  decidiAutomazione: (
    conversationId: string,
    messageId: string,
    scelta: 'crea' | 'no' | 'cambia'
  ) => Promise<AutomationResult>
  decidiMemoria: (conversationId: string, messageId: string, keep: boolean) => Promise<PersistedState>
  /** Marks an answer as good or to improve; `none` takes the mark away. Nothing leaves the computer. */
  valutaRisposta: (conversationId: string, messageId: string, vote: 'good' | 'bad' | 'none') => Promise<PersistedState>
  /** Asks the model which lines of the base note to merge or drop. Changes nothing: the user decides. */
  propostePulizia: () => Promise<NoteCleanupResult>
  setActive: (id: string) => Promise<PersistedState>
  patchConversation: (
    id: string,
    patch: { mode?: Mode; model?: string; webSearch?: boolean; quadernoId?: string; tag?: ChatTag | 'none' }
  ) => Promise<PersistedState>
  /**
   * Asks the model one thing and waits for the whole answer. The iPhone shortcut uses it.
   * The chat is saved and does not become the open one.
   */
  chiedi: (text: string) => Promise<AskResult>
  startChat: (request: ChatStart) => void
  stopChat: () => void
  onChatEvent: (callback: (event: ChatEvent) => void) => () => void
  onCommand: (callback: (command: Command) => void) => () => void
  /** The small window opened with a shortcut. Only the window of the computer: the phone has none. */
  quick: {
    /** Closes it and opens this chat in the main window. */
    open: (chatId: string) => void
    /** Sends the message typed there. No external tools: nobody can say yes on a card in that window. */
    start: (request: ChatStart) => void
    /** Hides it. */
    close: () => void
    /** Sets its height, in pixels, to fit the answer. */
    size: (height: number) => void
  }
  exportMarkdown: (defaultName: string, content: string) => Promise<ExportResult>
  /** Saves the whole chat as a Word file. Only the window. */
  exportDocx: (defaultName: string, content: string) => Promise<ExportResult>
  /** Saves the whole chat as a PDF. Only the window: the phone has no menu line for it. */
  exportPdf: (defaultName: string, content: string) => Promise<ExportResult>
  /** Opens the Mac's share menu (AirDrop…) with the chat as a PDF. Only the window, on the Mac. */
  shareChat: (defaultName: string, content: string) => Promise<ExportResult>
  /** Reads the text in pictures with Apple's Vision (Mac). null when it cannot. Only the window. */
  readImageText?: (images: string[]) => Promise<string[] | null>
  /** Opens the iPhone's camera or document scanner (Continuity Camera). null without the Mac helper. Only the window. */
  scanFromIphone?: () => Promise<{ name: string; type: string; data: Uint8Array }[] | null>
  /** Turns an audio file into text with Apple's speech recognition (Mac, offline). Only the window. */
  transcribeAudio?: (
    data: Uint8Array,
    extension: string,
    locale: string
  ) => Promise<{ text: string } | { error: 'unsupported' | 'model-missing' | 'failed' }>
  /**
   * Dictation with Apple's speech recognition (Mac, offline). `start` resolves false when it cannot
   * run (older Mac, model not installed, no permission): the caller then uses the browser's.
   * Only the window.
   */
  voice?: {
    start: (locale: string, onText: (text: string) => void, onEnd: () => void) => Promise<boolean>
    stop: () => void
  }
  /** Whether the Services entry «Chiedi a Fioca» is installed. Only the window, on the Mac. */
  macServiceState: () => Promise<boolean>
  /** Installs or removes the Services entry; returns whether it is installed afterwards. */
  setMacService: (on: boolean) => Promise<boolean>
  leggiArchivio: () => Promise<BackupFile>
  /** The latest errors of the model, the search and the automations, without personal data. */
  leggiRegistroErrori: () => Promise<ErrorEntry[]>
  /** How Fioca is doing: version, model, size of the data, what is on. No chat text. */
  leggiSalute: () => Promise<HealthReport>
  /** The summary of how the models were used in the last days: only numbers. */
  /** The chats that are about the same as the words, found by meaning. Needs Ollama here and its embedding model. */
  cercaPerSignificato: (query: string) => Promise<{ ids: string[] } | { off: 'missing-model' | 'not-here' | 'failed' }>
  leggiUso: () => Promise<UsageSummary>
  /** Forgets the numbers of that summary. */
  azzeraUso: () => Promise<UsageSummary>
  salvaFile: (defaultName: string, content: string) => Promise<ExportResult>
  importaArchivio: (file: unknown) => Promise<ImportResult>
  pickPython: () => Promise<string | null>
  /** Only the window: asks for a folder an automation may read at every run. null if cancelled. */
  pickWatchedFolder?: () => Promise<string | null>
  /** Asks for the folder of the weekly copy. Only the window; null if cancelled. */
  pickCopyFolder: () => Promise<string | null>
  /** The «Fioca» folder in iCloud Drive (made if missing), or null where iCloud Drive is not on. */
  icloudCopyFolder: () => Promise<string | null>
  /** When the last weekly copy was made and, if it failed, why. Only the window. */
  autoCopyStatus: () => Promise<AutoCopyStatus>
  apriQuaderno: (id: string) => Promise<{ ok: boolean; errore?: string }>
  /** Creates or changes: without an id it is new. From another device only with the code on. */
  salvaAutomazione: (automation: Partial<Automation>) => Promise<AutomationResult>
  eliminaAutomazione: (id: string) => Promise<AutomationResult>
  /** Starts right away, in a new chat. */
  provaAutomazione: (id: string) => Promise<AutomationResult>
  /** Creates or changes a prompt: without an id it is new. Allowed from every device. */
  salvaPrompt: (prompt: Partial<SavedPrompt>) => Promise<PromptResult>
  eliminaPrompt: (id: string) => Promise<PromptResult>
  openExternal: (url: string) => Promise<void>
  kind?: 'remote'
  remoteInfo?: () => Promise<RemoteInfo>
  /** Only in the computer's window: the Calendar permission of a Fioca with the ad-hoc signature. */
  calendarPermission?: { adHoc: () => Promise<boolean>; openSettings: () => Promise<void> }
  /** Only in the computer's window: downloads and installs, not to be asked from outside. */
  preparazione?: SetupApi
  /** Only in the computer's window: external programs and the yes to their calls. */
  mcp?: McpApi
  /**
   * Only in the computer's window: reads the files written in the message, after permission.
   * `model` is the chat's model: if it goes online, the permission request says so.
   */
  guardaPercorsi?: (text: string, already: AlreadyAttached, model: string, chatId: string) => Promise<InspectedFiles>
}

/** What the message already has attached, so it is not added twice. */
export type AlreadyAttached = { documenti: string[]; foto: boolean }

/** Outcome of reading the files written in a message. */
export type InspectedFiles =
  | { esito: 'niente' | 'annulla' }
  | { esito: 'errore'; errore: string }
  | { esito: 'letti'; elementi: { nome: string; mime: string; dati: Uint8Array }[] }

/** How the other devices reach this computer. */
export type RemoteInfo = {
  role: 'host' | 'client'
  lanLink: string | null
  /** Why the server for the other devices did not start. */
  errore?: string | null
  /** Addresses to open on the phone, without the code. */
  indirizzo?: string | null
  nome?: string | null
  /** Another device has connected since Fioca was opened. */
  visto?: boolean
}

/** A model suggested for this computer. */
export type RecommendedModel = { nome: string; peso: string; numCtx: number }

/** Progress of a model download, in bytes. */
export type DownloadProgress = { nome: string; fatto: number; totale: number; errore?: string; finito?: boolean }

/** State of web search: ready, to be set up, or Python is missing. */
export type SearchSetup = { stato: 'pronta' | 'da-preparare' | 'manca-python'; inCorso?: boolean; errore?: string }

/** What is needed to start, as it stands now. */
export type SetupState = {
  memoriaGb: number
  videoGb: number | null
  consigliato: RecommendedModel
  status: OllamaStatus
  modello: string
  scaricamento: DownloadProgress | null
  ricerca: SearchSetup
  dispositivoVisto: boolean
  /** This computer is a Mac. */
  mac: boolean
  /** Calendar and Reminders permission. Null when this computer cannot say. */
  access: { calendar: 'ok' | 'denied' | 'unknown'; reminders: 'ok' | 'denied' | 'unknown' } | null
}

/** A model Ollama holds on this computer. `nuvola` ones run online and take no space. */
type InstalledModel = { nome: string; byte: number; nuvola: boolean; inUso: boolean }

/** What the settings show to manage models. `locale` is false when they are not on this disk. */
export type ModelList = { locale: boolean; modelli: InstalledModel[]; liberoByte: number | null }

/** Result of the trial question to the model. */
export type TrialResult = { ok: boolean; secondi: number; testo?: string; errore?: string }

/** Setup calls, window only. ! Never add them to operations.ts. */
export type SetupApi = {
  /** With `recheck`, Python is checked again too, which takes a few seconds. */
  stato: (recheck?: boolean) => Promise<SetupState>
  scarica: (name: string) => Promise<void>
  ferma: () => Promise<void>
  usa: (name: string) => Promise<void>
  prova: () => Promise<TrialResult>
  preparaRicerca: () => Promise<SearchSetup>
  /** True the first time: then the two questions must be asked. */
  primaVolta: () => Promise<boolean>
  sceltaFatta: () => Promise<void>
  /** LM Studio or Jan already running on this computer. */
  trovaServer: () => Promise<FoundServer[]>
  /** Models on this disk, for the settings. */
  modelli: () => Promise<ModelList>
  /** Deletes one; refuses the model in use. */
  eliminaModello: (name: string) => Promise<void>
}
