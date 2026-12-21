// The other computers of the house paired with this one: what they are, and what they may change from there.
import type { Settings } from './types'
import { isObject } from './validate'

/**
 * What a paired computer is, as the server's window shows it. The key itself is never here:
 * the server only keeps its hash.
 */
export type DeviceKey = {
  id: string
  name: string
  created: number
  /** When the key was last used, or null if never. */
  lastUsed: number | null
}

/** What a paired computer may do, switched on one by one by who is at the server. ! All off to begin with. */
export type DevicePermissions = {
  /** Choose where the model is and what goes with it: server, addresses, API key. */
  connections: boolean
  /** Telegram, Calendar, scripts, lock, other computers: what Fioca may do by itself. */
  services: boolean
}

export const NO_PERMISSIONS: DevicePermissions = { connections: false, services: false }

/** The settings each permission opens. */
const OPENED: Record<keyof DevicePermissions, (keyof Settings)[]> = {
  connections: ['ollamaUrl', 'searxngUrl', 'provider', 'openaiBaseUrl', 'apiKey', 'extraHeaders'],
  services: [
    'calendarUrl',
    'telegramOn',
    'telegramToken',
    'telegramUsers',
    'telegramAutomations',
    'peers',
    'lockOn',
    'lockMinutes',
    'lockOnSleep',
    'waitForCharger',
    'apriAllAvvio',
    'quickShortcut',
    'calendarOn',
    'calendarWriteOn',
    'remindersOn'
  ]
}

/** Of those, the ones that can be written from there and never read. */
export const SECRET_FIELDS = ['apiKey', 'extraHeaders', 'calendarUrl', 'telegramToken'] as const

/**
 * The permissions as saved or received, with anything unknown off.
 *
 * @param value - not trusted
 * @returns every permission, on only when it is exactly `true`
 */
export const devicePermissionsFrom = (value: unknown): DevicePermissions => ({
  connections: isObject(value) && value.connections === true,
  services: isObject(value) && value.services === true
})

/**
 * The settings of the server a paired computer may change.
 *
 * ! What is in no permission stays with who is at the server, whatever is switched on: how long the chats are kept,
 * the folder of the copies, the path of Python (it is a program this computer would start), running scripts and
 * writing files, and these permissions themselves.
 *
 * @param permissions - what was switched on
 * @returns the names of the settings
 */
export const fieldsForDevice = (permissions: DevicePermissions): Set<keyof Settings> =>
  new Set(
    (Object.keys(OPENED) as (keyof DevicePermissions)[]).flatMap((name) => (permissions[name] ? OPENED[name] : []))
  )

/** What the window shows to pair a computer, or why it cannot: `unsafe` when no key can be kept locked here. */
export type PairingScreen =
  /** `mark` is the start of the fingerprint, the same on both screens. */
  | { code: string; expires: number; address: string; mark: string }
  | { problem: 'closed' | 'unsafe' | 'offline' | 'busy' }

/** The server this computer is paired with, as its window shows it. `mark` is the start of its fingerprint. */
export type PairedServer = { address: string; mark: string }

/** What came of pairing: `silent` when nobody answers there, `unsafe` when the key cannot be kept locked here. */
export type PairResult = { server: PairedServer } | { problem: 'address' | 'code' | 'silent' | 'unsafe' }

/** Why the pages of the server do not open: `revoked` when it no longer knows this computer. Empty when they do. */
export type OpenProblem = '' | 'none' | 'changed' | 'silent' | 'revoked'

/** What the window asks of its own computer about pairing, on both sides. ! Never in `operations.ts`. */
export type PairingApi = {
  /** The computers paired with this one. Only the window. */
  devices?: {
    list: () => Promise<DeviceKey[]>
    code: () => Promise<PairingScreen>
    /** Switches the code off. */
    stop: () => Promise<void>
    revoke: (id: string) => Promise<DeviceKey[]>
  }
  /** The server this computer is paired with. Only the window. */
  paired?: {
    read: () => Promise<PairedServer | null>
    pair: (address: string, code: string) => Promise<PairResult>
    /** Opens its pages; gives what went wrong, or an empty text. */
    open: () => Promise<OpenProblem>
    forget: () => Promise<void>
  }
}
