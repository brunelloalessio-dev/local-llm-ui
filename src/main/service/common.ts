import { addressesForOthers } from '../../shared/modelLocation'
import type { Body } from '../../shared/operations'
import type { Settings } from '../../shared/types'
import { replyInProgress } from '../chat'
import { computerTexts } from '../language'
import { getAutomations, getPrompts, getSettings, getState, sortedConversations, syncNotebooks } from '../store'
import { getLists } from '../tickLists'

/** Who is asking: the window on the computer, or another device. */
export type Caller = { remoto: boolean }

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
  'apriAllAvvio',
  'quickShortcut',
  'calendarOn',
  'calendarWriteOn',
  'codeRunOn',
  'filesWriteOn',
  'remindersOn',
  'retentionDays',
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
    ...addressesForOthers(state.settings)
  }
  return {
    settings: (caller.remoto ? forOthers : state.settings) as Settings,
    conversations: sortedConversations(),
    activeId: state.activeId,
    automazioni: getAutomations(),
    prompts: getPrompts(),
    lists: getLists(),
    inCorso: replyInProgress()
  }
}

/** A request that runs by itself is decided by whoever is at the computer, or has the code. */
export const automationsLocked = (caller: Caller): boolean => caller.remoto && !getSettings().richiediCodice
/** Why a phone without the code cannot change the automations. */
export const onlyWithCode = (): string => computerTexts().errors.automationsNeedCode
