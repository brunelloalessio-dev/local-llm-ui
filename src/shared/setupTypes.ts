// The types of the first start and of the model setup, moved out of types.ts.
import type { HubModel } from './huggingFace'
import type { FoundServer } from './localServers'
import type { OllamaStatus } from './types'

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
  /** The Ollama program is on this computer, so the checklist can offer to open it. */
  ollamaInstalled: boolean
  /** This computer is a Mac. */
  mac: boolean
  /** A Mac with an Apple processor, where Ollama runs MLX models. Missing from a computer of an older version. */
  appleSilicon?: boolean
  /** Calendar and Reminders permission. Null when this computer cannot say. */
  access: { calendar: 'ok' | 'denied' | 'unknown'; reminders: 'ok' | 'denied' | 'unknown' } | null
}

/** A model Ollama holds on this computer. `nuvola` ones run online and take no space. */
type InstalledModel = { nome: string; byte: number; nuvola: boolean; inUso: boolean }

/** What the settings show to manage models. `locale` is false when they are not on this disk. */
export type ModelList = {
  locale: boolean
  modelli: InstalledModel[]
  liberoByte: number | null
  /** The memory a model must fit in: the video card's when it can be read, otherwise the computer's. */
  memoriaByte?: number | null
}

/** Result of the trial question to the model. */
export type TrialResult = { ok: boolean; secondi: number; testo?: string; errore?: string }

/** How a model did in the quick tool trial: its first choices, and the average seconds per question. */
export type ToolTrialResult = { right: number; acceptable: number; wrong: number; total: number; seconds: number }

/** Setup calls, window only. ! Never add them to operations.ts. */
export type SetupApi = {
  /** With `recheck`, Python is checked again too, which takes a few seconds. */
  stato: (recheck?: boolean) => Promise<SetupState>
  /** Starts a download; with `downloadOnly` the model is only downloaded, without becoming the one of new chats. */
  scarica: (name: string, downloadOnly?: boolean) => Promise<void>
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
  /** Looks for models on Hugging Face; the text typed is all that leaves this computer. */
  cercaModelli: (text: string) => Promise<HubModel[]>
  /** Deletes one; refuses the model in use. */
  eliminaModello: (name: string) => Promise<void>
  /** The quick tool trial of an installed model: it loads the model. */
  provaStrumenti: (name: string) => Promise<ToolTrialResult>
  /** Opens the Ollama program, when it is installed. */
  apriOllama: () => Promise<void>
}
