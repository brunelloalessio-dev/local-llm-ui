// The settings as they are saved on disk and travel to the screens. Part of `types.ts`, which re-exports it.
import type { DevicePermissions } from './devices'
import type { Peer } from './peers'
import type { SceltaLingua } from './lingue/index'
import type { TagNames } from './chatTag'
import type { QuickShortcut } from './quickShortcut'
import type { Notebook } from './types'

/** The kind of model server. */
export type Provider = 'ollama' | 'openai'

/** The settings. ! Field names are stored on disk, and each needs its row in `CHECKS` (requests.ts). */
export type Settings = {
  ollamaUrl: string
  /** Address of the person's own SearXNG server; empty means DuckDuckGo. */
  searxngUrl: string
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
  /** When a chat fills most of the context, the old part is summarised after the answer. */
  autoSummary: boolean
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
  /** The sheets of the week and of the morning show the birthdays of the Mac's Contacts. Off to begin with, only on this computer. */
  birthdaysOn: boolean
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
  /** Extra request headers for the OpenAI server, one `Name: value` per line. ! It never goes out to the phone. */
  extraHeaders: string
  /**
   * Private calendar address (https, or webcal which is stored as https). Empty: not set.
   * ! It never goes out to the phone. On a Mac the Calendar app is used instead.
   */
  calendarUrl: string
  /** Telegram bot switch. Off by default. ! Only on this computer: the messages pass through Telegram's servers. */
  telegramOn: boolean
  /** Other computers with Fioca at home, for the phone to jump to. Written only from the computer. */
  peers: Peer[]
  /** The window locks and opens with Touch ID. Off to start with; only the computer changes it. */
  lockOn: boolean
  /** Minutes without use before it locks: one of `LOCK_MINUTES`, 0 is only at start. */
  lockMinutes: number
  /** It also locks when the Mac sleeps or the screen locks. Off to start with. */
  lockOnSleep: boolean
  /** Token of the Telegram bot. ! A secret like the API key: it never goes out to the phone. */
  telegramToken: string
  /** Telegram ids allowed to write to the bot, separated by commas. Anyone else is ignored. */
  telegramUsers: string
  /** The results of the automations go to the bot too. Off to start with. */
  telegramAutomations: boolean
  /** Automations do not start before this moment (ms since 1970); the ones missed meanwhile are not made up for. 0: not paused. */
  automationsPausedUntil: number
  /** Heavy automations wait for the charger when the battery is low. Only this computer changes it. */
  waitForCharger: boolean
  /** The town of the weather on the morning sheet; empty: none. ! It says where one lives: only on this computer. */
  morningPlace: string
  /** The news of the day on the morning sheet. */
  morningNews: boolean
  /** The newspapers it reads: ids of `NEWSPAPERS`, or addresses. Empty: the usual ones of the language. */
  morningFeeds: string[]
  /** What the paired computers may change from there. Only who is at this computer decides it. */
  devicePermissions: DevicePermissions
  /** 0 keeps every chat. Otherwise the older ones are removed at start. */
  retentionDays: number
  /** Keeps the sound of voice notes for some days, to hear a sentence again. Only this computer changes it. */
  keepVoiceNotes: boolean
  /** Folder for the weekly copy of the chats. Empty: off. ! Only on this computer; it never goes out to the phone. */
  autoCopyFolder: string
  /** Time (HH:MM) of the digest automation, if it is on. Empty: off. Follows `automazioni`. */
  digestOra: string
  /** Note of the active project. Kept in step with that project. */
  nota: string
  quaderni: Notebook[]
  /** What the person calls the colours of the chats, the same on every device. */
  tagNames: TagNames
  /** Project of new chats. */
  quadernoId: string
  /** Interface language. `auto` follows the device. */
  lingua: SceltaLingua
  /**
   * When the monthly tidy of the base note was last offered, in milliseconds.
   * Missing: never offered. A note that has just grown long enough is stamped, so it waits a month.
   */
  noteTidyAt?: number
  /**
   * Set at startup when dati.json was damaged: the day of the copy the chats came back from
   * (`YYYY-MM-DD`), or `none` if no copy could be read. Missing once the notice is dismissed.
   */
  restoredFrom?: string
}
