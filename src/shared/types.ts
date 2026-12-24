import type { SpokenTimes } from './spokenTimes'
import type { SecurityApi } from './securityApi'
import type { ChatImportResult } from './chatImport'
import type { ConversationPatch } from './conversationPatch'
import type { SealedFile } from './encryption'
import type { CodingAction, CodingLevel } from './coding'
import type { CardApi } from './cardApi'
import type { DevicePermissions, PairingApi } from './devices'
import type { DeadlinesApi } from './deadlines'
import type { BookReviewApi } from './bookReview'
import type { DossierApi } from './dossier'
import type { FillApi } from './fillTemplate'
import type { TidyApi } from './tidy'
import type { WhisperApi } from './whisperInstall'
import type { LedgerApi } from './ledger'
import type { DiaryApi } from './diary'
import type { MorningApi } from './morning'
import type { FaceApi } from './faceToFace'
import type { KeptThing } from './kept'
import type { TagNames } from './chatTag'
import type { KeptApi } from './keptApi'
import type { CodingApi } from './codingApi'
import type { ProjectDocumentsApi } from './projectDocuments'
import type { WeekAnswer } from './week'
import type { Automation } from './automations'
import type { SavedPrompt } from './prompts'
import type { TickList } from './tickList'
import type { ListApi, RemoteInfo } from './listApi'
import type { AlreadyAttached, InspectedFiles } from './listApi'
import type { McpApi } from './mcp'
import type { RunOutcome } from './digest'
import type { ErrorEntry } from './errorLog'
import type { UseKind } from './usageStats'
import type { HealthReport } from './health'
import type { TrashedChat, TrashLine } from './trash'
import type { SetupApi } from './setupTypes'
import type { VoiceApi } from './voiceApi'
import type { AudioAnswer, VoiceNotesApi } from './voiceNotes'
import type { UsageSummary } from './usageStats'
import type { YearSummary } from './yearSummary'
import type { ChatTag } from './chatTag'
import type { NoteChange } from './noteCleanup'
export type { Settings } from './settingsType'
export type { ToolTrace, ReplyVersion, UiMessage, OllamaToolCall, OllamaMessage } from './messageTypes'
import type { Settings } from './settingsType'
import type { UiMessage, OllamaMessage, ReplyVersion } from './messageTypes'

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
  /** The model new chats of this project start with. Missing: the model of new chats in Settings. */
  model?: string
}

/** An attached document, already reduced to text; `tagliato` says it was cut. */
export type Attachment = {
  nome: string
  testo: string
  tagliato?: boolean
  /** Where the file was on the computer that serves Fioca. ! Never sent to other devices. */
  originalPath?: string
  /** For a meeting, where each sentence of `testo` starts in the recording. */
  times?: SpokenTimes
}

/** The origin of a chat that was continued from a point of a longer one. ! Stored on disk: the names do not change. */
export type ContinuedFrom = { id: string; title: string; summary: string }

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
  /** Its place among the pinned ones, once they were put in order by hand: 0 is the first. */
  pinOrder?: number
  /** A coloured dot next to the title, to find the chat at a glance. */
  tag?: ChatTag
  /** The model only has a summary: the messages stay visible in the chat. */
  contestoCompatto?: boolean
  /** A chat started with «Continue from here»: where it came from and the summary it starts with. */
  continuedFrom?: ContinuedFrom
  /** «What I decided so far», as last drawn by the model. */
  decisions?: ChatDecisions
  /** Tokens used after the last answer, as counted by Ollama. */
  contestoToken?: number
  /** Digest prepared on its own: the day (YYYY-MM-DD) it refers to. */
  digestDel?: string
  /** Written by an automation. */
  automatic?: boolean
  /** The day of the exam for the study cards of this chat, as `aaaa-mm-gg`. */
  examDay?: string
  /** Which automation wrote it, so the next run can compare with this answer. */
  automationId?: string
  /** A chat that is never saved: it lives in memory and goes when another chat is opened or Fioca closes. */
  temporary?: boolean
  /** The Telegram id this chat answers, when it was written through the bot. */
  telegramId?: string
  /** External functions this chat may use without asking, as `programId:function`. */
  allowedTools?: string[]
  /** A coding chat: the repository it works in (see `shared/coding.ts`). */
  repoId?: string
  /** How much it may do without asking. Missing: every step asks. */
  codingLevel?: CodingLevel
  /** Plan mode: the model reads and writes a plan, and changes nothing until the person says go. */
  codingPlan?: boolean
  /** Each change the person approves is committed on its own. Off to start with. */
  codingCommit?: boolean
  /** Steps it may repeat without asking, given with «Apply and remember» (see `grantKey`). */
  codingAllowed?: string[]
  /** What was written and run, when and by whom. */
  codingLog?: CodingAction[]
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
  /** Chats deleted in the last days, which can still be brought back. Missing: none. */
  trash?: TrashedChat[]
  /** Lists to tick (shopping, things to do). Missing: none. */
  lists?: TickList[]
  /** Sheets, tables and charts kept by hand. Missing: none. */
  kept?: KeptThing[]
  /** Only in the snapshots sent to a screen: it is not on disk. */
  inCorso?: InProgress | null
  /** Only in the snapshots: this computer has no Reminders to write in, and opens a file for its calendar instead. */
  opensFiles?: boolean
  /** Only in the snapshot for a paired computer: how the server calls it, and what it may change. */
  device?: { name: string; permissions: DevicePermissions }
}

/** Whether the computer's sound can join a meeting: `denied` when macOS refused, `unsupported` elsewhere. */
export type ComputerAudioStatus = 'ok' | 'denied' | 'unsupported'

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
  /** Bytes on disk of each model kept here, by name. */
  sizes?: Record<string, number>
  /** Models kept here that see pictures, as far as Ollama says. */
  seeing?: string[]
  /** Models kept here that can call tools, as far as Ollama says. */
  tooling?: string[]
  /** For each kind of request, the models that kept failing on it here lately (`weakAt`). */
  weakAt?: Partial<Record<UseKind, string[]>>
  /** Bytes the loaded models take in memory now. */
  inMemory?: number
  /** Bytes of memory of the computer that runs Ollama. */
  memory?: number
  /** Bytes of that memory free for a new model now; only when Ollama runs on this computer. */
  available?: number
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
  /** The text open beside the chat: the model reads it, and proposes changes in it. */
  writingId?: string
  /** Nobody is in front of the answer to say yes: the plan switch does not apply. */
  unattended?: boolean
  /** Written through the Telegram bot: nothing is read from this computer (Calendar, Reminders). Set only here, never by a request from the network. */
  telegram?: boolean
  /** A file sent from the share sheet of a phone: nobody is in front, but its card waits in the chat. Set only here, never by a request from the network. */
  sent?: boolean
  /** Written in the panel beside the open chat: answering must not open this one. */
  beside?: boolean
  mode: Mode
  model: string
  webSearch: boolean
}

/** A request to rewrite the last answer. The model gets `previous` along with the instruction. */
export type Rewrite = {
  kind: 'shorter' | 'longer' | 'simpler' | 'formal' | 'translate' | 'check'
  /** One of `TRANSLATE_TARGETS`, only for `translate`. */
  language?: string
  /** The answer being rewritten. */
  previous: string
}

import type { ChatEvent } from './chatEvent'
import type { WindowList } from './windowPhoto'
import type { ChatDecisions } from './decisions'
import type { FeedbackReason } from './feedback'
export type { ChatEvent }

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

export type { AutoCopyStatus } from './autoCopy'
import type { AutoCopyStatus } from './autoCopy'

/** A backup file. ! `lume: 1` marks the format and must stay. */
export type BackupFile = {
  lume: 1
  esportato: number
  quaderni: Notebook[]
  quadernoId: string
  /** The names of the colours of the chats, with the same rule as the lists. */
  tagNames?: TagNames
  conversations: Conversation[]
  /** The lists to tick. Missing in copies made before they existed: then the lists of now stay. */
  lists?: TickList[]
  /** The collection of sheets, tables and charts, with the same rule. */
  kept?: KeptThing[]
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
/**
 * What «Rifai» on a selected passage gave: the answer changed in place (`passage` is the new Markdown),
 * with the old one kept as `versioni[version]`; or why nothing changed (the passage is not in the answer, the model failed,
 * the chat is answering).
 */
export type PassageRedoResult =
  | { ok: true; version: number; passage: string; state: PersistedState }
  | { ok: false; reason: 'notFound' | 'failed' | 'busy' }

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
export type Command =
  | 'new-chat'
  | 'settings'
  | 'morning'
  | 'diary'
  | 'quick-reset'
  | 'talk-stop'
  | 'retry'
  | 'copy-last'
  | 'web'
  | 'sidebar'
  | `apri:${string}`
  | `ask:${string}`

/**
 * Everything the interface can ask of the computer (`window.lume`).
 * ! The same names are used over the network: see operations.ts.
 */
export type LumeApi = CardApi &
  FaceApi &
  KeptApi &
  VoiceNotesApi &
  DeadlinesApi &
  BookReviewApi &
  DossierApi &
  DiaryApi &
  FillApi &
  TidyApi &
  WhisperApi &
  LedgerApi &
  MorningApi &
  PairingApi &
  ProjectDocumentsApi &
  /** The week sheet. Only the computer's window has it: the phone is not given the week. */
  {
    /** `birthdays` also reads the Contacts: only the sheet of the week asks for them. */
    week?: { read: (birthdays?: boolean) => Promise<WeekAnswer> }
  } /** A meeting recording. Only the window keeps the file and can play it back. */ & {
  meetings?: {
    keep: (data: Uint8Array) => Promise<string | null>
    /** Whether the sound of voice notes is to be kept. */
    keepsVoice: () => Promise<boolean>
    keepVoice: (data: Uint8Array) => Promise<string | null>
    read: (chatId: string, messageId: string, index: number) => Promise<Uint8Array | null>
  }
} & ListApi &
  CodingApi &
  SecurityApi & {
    getState: () => Promise<PersistedState>
    saveSettings: (settings: Partial<Settings>) => Promise<PersistedState>
    ollamaStatus: () => Promise<OllamaStatus>
    unloadModel: (model: string) => Promise<OllamaStatus>
    /** Loads the model of a chat while its message is written. True once it is in memory. */
    scaldaModello: (model: string) => Promise<{ loaded: boolean }>
    createConversation: (quadernoId?: string) => Promise<PersistedState>
    /** A chat that is not saved: it goes when another chat is opened or Fioca closes. */
    creaChatTemporanea: () => Promise<PersistedState>
    renameConversation: (id: string, title: string) => Promise<PersistedState>
    deleteConversation: (id: string) => Promise<PersistedState>
    /** Brings back a chat deleted since Fioca was opened. */
    ripristinaConversazione: (id: string) => Promise<PersistedState>
    /** The chats deleted in the last days, newest first. */
    leggiCestino: () => Promise<TrashLine[]>
    /** Removes one chat from the bin for good; returns the bin. */
    eliminaDalCestino: (id: string) => Promise<TrashLine[]>
    /** Empties the bin for good. */
    svuotaCestino: () => Promise<TrashLine[]>
    fissaConversazione: (id: string, pinned: boolean) => Promise<PersistedState>
    /** Copies the chat up to one answer into a new open chat. */
    diramaChat: (id: string, messageId: string) => Promise<PersistedState>
    /** Opens a temporary chat that asks about one answer, leaving the chat it is in as it is. */
    chiediAMargine: (id: string, messageId: string) => Promise<PersistedState>
    /** The same, in a panel beside the chat: the original stays open and the new chat is only a temporary one next to it. */
    apriMargine: (id: string, messageId: string) => Promise<PersistedState>
    /** Keeps a side chat: it becomes an ordinary chat, titled by its first question, and opens. */
    tieniMargine: (id: string) => Promise<PersistedState>
    rewindLastTurn: (id: string) => Promise<RewindResult>
    compattaChat: (id: string) => Promise<CompactResult>
    /** Draws «What I decided so far» from the chat with its model and saves it on the chat. */
    estraiDecisioni: (id: string) => Promise<CompactResult>
    /** Answers the card of a proposed automation: create it, drop it or open it in the automations. */
    decidiAutomazione: (
      conversationId: string,
      messageId: string,
      scelta: 'crea' | 'no' | 'cambia'
    ) => Promise<AutomationResult>
    decidiMemoria: (conversationId: string, messageId: string, keep: boolean) => Promise<PersistedState>
    /** Marks an answer as good or to improve; `none` takes the mark away. Nothing leaves the computer. */
    valutaRisposta: (
      conversationId: string,
      messageId: string,
      vote: 'good' | 'bad' | 'none',
      reason?: FeedbackReason
    ) => Promise<PersistedState>
    /** Makes an earlier version of a redone answer the one in the chat; the one it replaces takes its place. */
    tieniVersione: (conversationId: string, messageId: string, index: number) => Promise<PersistedState>
    /** Writes a passage selected in an answer again, in place: the old answer becomes an earlier version. */
    rifaiPezzo: (conversationId: string, messageId: string, passage: string) => Promise<PassageRedoResult>
    /** Puts a bookmark on a message, or takes it away. */
    segnaMessaggio: (conversationId: string, messageId: string, starred: boolean) => Promise<PersistedState>
    /** Asks the model which lines of the base note to merge or drop. Changes nothing: the user decides. */
    propostePulizia: () => Promise<NoteCleanupResult>
    setActive: (id: string) => Promise<PersistedState>
    patchConversation: (id: string, patch: ConversationPatch) => Promise<PersistedState>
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
      /** The text copied elsewhere, offered to summarise or translate; empty for none. */
      copied: () => Promise<string>
    }
    /** «Talk to Fioca» in the background: the ball above other windows. Only the window of the computer. */
    talk: {
      /** Shows the ball and puts the big window away. */
      background: () => void
      /** Tells the ball what the voice loop is doing: a phase word and a level from 0 to 1. */
      state: (phase: string, level: number) => void
      /** The voice conversation closed: the ball goes away. */
      ended: () => void
      /** From the ball: brings the big window back. */
      back: () => void
      /** From the ball: stops the conversation. */
      stop: () => void
      /** In the ball: what the big window says about the loop. */
      onState: (callback: (phase: string, level: number) => void) => () => void
    }
    /** Tells the computer that this window asked for less movement, so the menu bar flame stays still. Only the window of the computer. */
    lessMotion?: (on: boolean) => void
    exportMarkdown: (defaultName: string, content: string) => Promise<ExportResult>
    /** Starts dragging a file made by a card toward a folder or a mail. Only the window of the computer. */
    dragOut?: (name: string, content: string | Uint8Array) => void
    /** Saves the whole chat, or a text written with Fioca, as a Word file. Only the window. */
    exportDocx: (defaultName: string, content: string, as?: 'writing') => Promise<ExportResult>
    /** Saves the whole chat as a PDF. Only the window: the phone has no menu line for it. */
    exportPdf: (defaultName: string, content: string, as?: 'writing') => Promise<ExportResult>
    /** Saves an answer as a picture (PNG). Only the window: missing elsewhere. */
    exportImage?: (defaultName: string, content: string) => Promise<ExportResult>
    /** Opens the Mac's share menu (AirDrop…) with the chat as a PDF. Only the window, on the Mac. */
    shareChat: (defaultName: string, content: string) => Promise<ExportResult>
    /** Reads the text in pictures with Apple's Vision (Mac). null when it cannot. Only the window. */
    readImageText?: (images: string[]) => Promise<string[] | null>
    /** Opens the iPhone's camera or document scanner (Continuity Camera). null without the Mac helper. Only the window. */
    /** The copies on this computer, and putting one back. Only the window. */
    copies?: {
      list: () => Promise<LocalCopy[]>
      restore: (name: string) => Promise<{ ok: boolean; errore?: string; scadute?: number }>
    }
    scanFromIphone?: () => Promise<{ name: string; type: string; data: Uint8Array }[] | null>
    /**
     * Asks for the computer's own sound for the next recording of a meeting, and says whether it can come.
     * Only the window, on the Mac and Windows.
     */
    computerAudio?: () => Promise<ComputerAudioStatus>
    /** One picture of a window the person picks, for the message. Only the window, on the Mac and Windows. */
    windowPhoto?: {
      list: () => Promise<WindowList>
      /** The JPEG of a window of the last list; null when it is gone. */
      take: (id: string) => Promise<Uint8Array | null>
      /** Opens the page of the Mac's settings where the permission is given. */
      openSettings: () => Promise<void>
    }
    /** The text of an old `.doc` or `.xls`, read on the computer; null when it cannot be read. Only the window. */
    readOldOffice?: (data: Uint8Array, extension: string) => Promise<string | null>
    /** Turns an audio file, even a long one, into text on this computer. Only the window. */
    transcribeAudio?: (data: Uint8Array, extension: string, locale: string) => Promise<AudioAnswer>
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
    leggiArchivio: () => Promise<BackupFile | SealedFile>
    /** The latest errors of the model, the search and the automations, without personal data. */
    leggiRegistroErrori: () => Promise<ErrorEntry[]>
    /** Forgets the errors kept on the computer. Only the window does it; from the phone the log stays. */
    svuotaRegistroErrori: () => Promise<ErrorEntry[]>
    /** How Fioca is doing: version, model, size of the data, what is on. No chat text. */
    leggiSalute: () => Promise<HealthReport>
    /** The summary of how the models were used in the last days: only numbers. */
    /** The chats that are about the same as the words, found by meaning. Needs Ollama here and its embedding model. */
    cercaPerSignificato: (
      query: string
    ) => Promise<{ ids: string[] } | { off: 'missing-model' | 'not-here' | 'failed' }>
    /** The counts of the year, from the chats on the computer: only numbers. */
    leggiAnno: () => Promise<YearSummary>
    leggiUso: () => Promise<UsageSummary>
    /** Forgets the numbers of that summary. */
    azzeraUso: () => Promise<UsageSummary>
    salvaFile: (defaultName: string, content: string) => Promise<ExportResult>
    importaArchivio: (file: unknown) => Promise<ImportResult>
    pickPython: () => Promise<string | null>
    /** Only the window: writes «Export my data» into a folder the person picks. */
    exportMyData?: () => Promise<ExportResult>
    /** Only in the window: picks an export of ChatGPT or Claude and brings its chats in. */
    importChats?: () => Promise<ChatImportResult>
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
    /** The person has looked at its last run: it leaves «To look at». */
    vistaAutomazione: (id: string) => Promise<AutomationResult>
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
    /** Only in the computer's window: Piper, the more natural voice for «Read aloud». */
    voce?: VoiceApi
    /** Only in the computer's window: external programs and the yes to their calls. */
    mcp?: McpApi
    /**
     * Only in the computer's window: reads the files written in the message, after permission.
     * `model` is the chat's model: if it goes online, the permission request says so.
     */
    guardaPercorsi?: (text: string, already: AlreadyAttached, model: string, chatId: string) => Promise<InspectedFiles>
  }

/** A copy of the chats kept on this computer: made before an update, or one of the daily ones. */
export type LocalCopy = { name: string; version?: string; day?: string }

export type { RemoteInfo, AlreadyAttached, InspectedFiles } from './listApi'
export type {
  RecommendedModel,
  DownloadProgress,
  SearchSetup,
  SetupState,
  ModelList,
  TrialResult,
  SetupApi
} from './setupTypes'
