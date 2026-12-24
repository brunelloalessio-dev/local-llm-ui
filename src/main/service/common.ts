import { addressesForOthers } from '../../shared/modelLocation'
import { fieldsForDevice, SECRET_FIELDS } from '../../shared/devices'
import type { Body } from '../../shared/operations'
import type { Settings } from '../../shared/types'
import { replyInProgress } from '../chat'
import { computerTexts } from '../language'
import { getAutomations, getPrompts, getSettings, getState, sortedConversations, syncNotebooks } from '../store'
import { getLists } from '../tickLists'

/**
 * Who is asking: the window on the computer, or another device. `device` is a paired computer that showed its own key
 * (`tlsServer.ts`); a phone with the code of the house has none.
 */
export type Caller = { remoto: boolean; device?: { id: string; name: string } }

const SECRETS = new Set<keyof Settings>(SECRET_FIELDS)

/** One operation: receives the request body and the caller. */
export type Handler = (body: Body, caller: Caller) => unknown

/** These cannot be changed from another device. */
// ! `retentionDays` is here because writing 1 from outside would wipe the chats at the next start.
export const SERVER_ONLY_FIELDS = [
  'pythonPath',
  'ollamaUrl',
  'searxngUrl',
  'provider',
  'openaiBaseUrl',
  'apiKey',
  'extraHeaders',
  'calendarUrl',
  'telegramOn',
  'peers',
  'lockOn',
  'lockMinutes',
  'lockOnSleep',
  'telegramToken',
  'telegramUsers',
  'telegramAutomations',
  'waitForCharger',
  'morningPlace',
  'morningNews',
  'morningFeeds',
  'devicePermissions',
  'apriAllAvvio',
  'quickShortcut',
  'calendarOn',
  'calendarWriteOn',
  'codeRunOn',
  'filesWriteOn',
  'remindersOn',
  'birthdaysOn',
  'retentionDays',
  'keepVoiceNotes',
  'autoCopyFolder'
] as const

/**
 * The state as sent to a client.
 *
 * @param caller - who is asking
 * @returns settings, chats, automations and the reply in progress
 */
export function snapshot(caller: Caller) {
  syncNotebooks()
  const state = getState()
  const { apiKey, extraHeaders, calendarUrl, telegramToken, ...withoutSecrets } = state.settings
  // ! API key, the calendar address, Python path and model address never go out to the other devices.
  const forOthers = {
    ...withoutSecrets,
    pythonPath: '',
    searxngUrl: '',
    autoCopyFolder: '',
    morningPlace: '',
    morningFeeds: [],
    ...addressesForOthers(state.settings)
  }
  // A paired computer with the permission sees the addresses it may change. ! The secrets it can write, never read.
  const opened = caller.device ? fieldsForDevice(state.settings.devicePermissions) : new Set<keyof Settings>()
  const shown = Object.fromEntries(
    [...opened].filter((field) => !SECRETS.has(field)).map((field) => [field, state.settings[field]])
  )
  return {
    ...(caller.device && { device: { name: caller.device.name, permissions: state.settings.devicePermissions } }),
    settings: (caller.remoto ? { ...forOthers, ...shown } : state.settings) as Settings,
    conversations: sortedConversations(),
    activeId: state.activeId,
    automazioni: getAutomations(),
    prompts: getPrompts(),
    lists: getLists(),
    inCorso: replyInProgress(),
    opensFiles: process.platform !== 'darwin'
  }
}

/** A request that runs by itself is decided by whoever is at the computer, has the code, or a key of their own. */
export const automationsLocked = (caller: Caller): boolean =>
  caller.remoto && !caller.device && !getSettings().richiediCodice

/**
 * The settings a caller may not change.
 *
 * @param caller - who is asking
 * @returns none for the window; for a paired computer, those its permissions do not open; for a phone, all of them
 */
export function lockedFields(caller: Caller): (keyof Settings)[] {
  if (!caller.remoto) return []
  const opened = caller.device ? fieldsForDevice(getSettings().devicePermissions) : new Set<keyof Settings>()
  return SERVER_ONLY_FIELDS.filter((field) => !opened.has(field))
}
/** Why a phone without the code cannot change the automations. */
export const onlyWithCode = (): string => computerTexts().errors.automationsNeedCode
