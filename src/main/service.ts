import { shell } from 'electron'
import { addressesForOthers } from '../shared/modelLocation'
import type { Body, OperationName } from '../shared/operations'
import { receivedSettings, knownMode } from '../shared/requests'
import type { Settings } from '../shared/types'
import { runNow } from './automationRunner'
import { decideProposal } from './proposalDecision'
import { setOpenAtLogin } from './loginItem'
import { compactConversation, busyMessage, replyInProgress, stopChat } from './chat'
import { publish } from './eventStream'
import { ollamaStatus, unloadModel } from './ollama'
import {
  syncNotebooks,
  createConversation,
  decideMemory,
  deleteConversation,
  deleteAutomation,
  exportArchive,
  notebookFile,
  pinConversation,
  getAutomations,
  getPrompts,
  savePrompt,
  deletePrompt,
  getConversation,
  getSettings,
  getState,
  importArchive,
  renameConversation,
  forkConversation,
  rewindLastTurn,
  restoreConversation,
  saveAutomation,
  saveConversation,
  setActive,
  sortedConversations,
  updateSettings
} from './store'
import { computerTexts, languageMayHaveChanged } from './language'
import { recentErrors } from './errorLog'
import { MODEL_NAME_MAX } from '../shared/limits'
import { boundedText } from '../shared/validate'

/** Who is asking: the window on the computer, or another device. */
export type Caller = { remoto: boolean }

/** These cannot be changed from another device. */
// ! `retentionDays` is here because writing 1 from outside would wipe the chats at the next start.
export const SERVER_ONLY_FIELDS = [
  'pythonPath',
  'ollamaUrl',
  'provider',
  'openaiBaseUrl',
  'apiKey',
  'apriAllAvvio',
  'retentionDays'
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
  const { apiKey, ...withoutKey } = state.settings
  // ! API key, Python path and model address never go out to the other devices.
  const forOthers = { ...withoutKey, pythonPath: '', ...addressesForOthers(state.settings) }
  return {
    settings: (caller.remoto ? forOthers : state.settings) as Settings,
    conversations: sortedConversations(),
    activeId: state.activeId,
    automazioni: getAutomations(),
    prompts: getPrompts(),
    inCorso: replyInProgress()
  }
}

/** A request that runs by itself is decided by whoever is at the computer, or has the code. */
const automationsLocked = (caller: Caller): boolean => caller.remoto && !getSettings().richiediCodice
/** Why a phone without the code cannot change the automations. */
const onlyWithCode = (): string => computerTexts().errors.automationsNeedCode

/** One operation: receives the request body and the caller. */
type Handler = (body: Body, caller: Caller) => unknown

/** After these the other screens reload. Not setActive: each one looks at the chat it likes. */
const MUTATING: OperationName[] = [
  'saveSettings',
  'createConversation',
  'renameConversation',
  'deleteConversation',
  'ripristinaConversazione',
  'fissaConversazione',
  'diramaChat',
  'rewindLastTurn',
  'compattaChat',
  'decidiMemoria',
  'decidiAutomazione',
  'patchConversation',
  'importaArchivio',
  'salvaAutomazione',
  'eliminaAutomazione',
  'provaAutomazione',
  'salvaPrompt',
  'eliminaPrompt'
]

/**
 * Wraps an operation so that the other screens are told to reload once it is done.
 *
 * @param run - the operation
 * @returns the wrapped one; for a promise it notifies when it settles
 */
function notifying(run: Handler): Handler {
  /** Tells every screen to reload. */
  const notify = () => publish({ type: 'cambiato' })
  return (body, caller) => {
    const result = run(body, caller)
    if (result instanceof Promise) return result.finally(notify)
    notify()
    return result
  }
}

/**
 * Builds the operations that the window and the network server share.
 * Everything in `body` comes from outside and is checked before use.
 *
 * @param afterSettings - called after the settings are saved
 * @returns the operations by name
 */
export function createService(afterSettings: () => void): Record<OperationName, Handler> {
  const operations: Record<OperationName, Handler> = {
    getState: (_body, caller) => snapshot(caller),

    ollamaStatus: () => ollamaStatus(getSettings()),

    unloadModel: async (body) => {
      const settings = getSettings()
      try {
        await unloadModel(settings, boundedText(body.model, MODEL_NAME_MAX) || settings.defaultModel)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return { ...(await ollamaStatus(settings)), error: message }
      }
      return ollamaStatus(settings)
    },

    saveSettings: (body, caller) => {
      const partial = receivedSettings(body)
      if (caller.remoto) for (const field of SERVER_ONLY_FIELDS) delete partial[field]
      // The digest time is an automation: the same rule applies.
      if (automationsLocked(caller)) delete partial.digestOra
      const before = getSettings().apriAllAvvio
      updateSettings(partial)
      if (getSettings().apriAllAvvio !== before) setOpenAtLogin(getSettings().apriAllAvvio)
      afterSettings()
      languageMayHaveChanged()
      return snapshot(caller)
    },

    createConversation: (body, caller) => {
      createConversation({ quadernoId: boundedText(body.quadernoId, 80) })
      return snapshot(caller)
    },

    renameConversation: (body, caller) => {
      // Whoever saves the title also shortens it.
      if (typeof body.title === 'string') renameConversation(boundedText(body.id), body.title)
      return snapshot(caller)
    },

    deleteConversation: (body, caller) => {
      const id = boundedText(body.id)
      // If it is answering there, stop first: what was written stays, for «Annulla».
      if (replyInProgress()?.conversationId === id) stopChat()
      deleteConversation(id)
      return snapshot(caller)
    },

    ripristinaConversazione: (body, caller) => {
      restoreConversation(boundedText(body.id))
      return snapshot(caller)
    },

    fissaConversazione: (body, caller) => {
      if (typeof body.fissata === 'boolean') pinConversation(boundedText(body.id), body.fissata)
      return snapshot(caller)
    },

    diramaChat: (body, caller) => {
      forkConversation(boundedText(body.id), boundedText(body.messageId, 80))
      return snapshot(caller)
    },

    rewindLastTurn: (body, caller) => {
      const result = rewindLastTurn(boundedText(body.id))
      return {
        text: result?.text ?? null,
        image: result?.image ?? null,
        images: result?.images ?? [],
        documento: result?.documento ?? null,
        documenti: result?.documenti ?? [],
        state: snapshot(caller)
      }
    },

    compattaChat: async (body, caller) => {
      const id = boundedText(body.id)
      const result = await compactConversation(id, (text) => publish({ type: 'activity', conversationId: id, text }))
      return { ...result, state: snapshot(caller) }
    },

    decidiMemoria: (body, caller) => {
      // Only a real yes or no: the string "false" must not count as yes.
      if (typeof body.tieni === 'boolean')
        decideMemory(boundedText(body.conversationId), boundedText(body.messageId), body.tieni)
      return snapshot(caller)
    },

    decidiAutomazione: (body, caller) => {
      const choice = body.scelta === 'crea' || body.scelta === 'no' || body.scelta === 'cambia' ? body.scelta : 'no'
      const result = decideProposal(
        boundedText(body.conversationId, 80),
        boundedText(body.messageId, 80),
        choice,
        automationsLocked(caller),
        onlyWithCode()
      )
      return { ...result, state: snapshot(caller) }
    },

    setActive: (body, caller) => {
      const id = boundedText(body.id)
      // An id that matches no chat is not saved. Empty means no chat is open.
      if (getConversation(id)) setActive(id)
      else if (body.id === '' || body.id == null) setActive(null)
      return snapshot(caller)
    },

    patchConversation: (body, caller) => {
      const conversation = getConversation(boundedText(body.id))
      if (!conversation) return snapshot(caller)
      conversation.mode = knownMode(body.mode) ?? conversation.mode
      const model = boundedText(body.model, MODEL_NAME_MAX)
      if (model) {
        conversation.model = model
        updateSettings({ defaultModel: model })
      }
      if (typeof body.webSearch === 'boolean') conversation.webSearch = body.webSearch
      if (getSettings().quaderni.some((notebook) => notebook.id === body.quadernoId)) {
        conversation.quadernoId = String(body.quadernoId)
      }
      saveConversation(conversation)
      return snapshot(caller)
    },

    leggiArchivio: () => exportArchive(),
    leggiRegistroErrori: () => recentErrors(),

    importaArchivio: (body, caller) => {
      // It replaces everything: with the home network open, only whoever is at the computer may.
      const refusal = caller.remoto
        ? computerTexts().errors.restoreOnlyComputer
        : replyInProgress()
          ? computerTexts().errors.waitThenRetry
          : ''
      const result = refusal ? { ok: false, errore: refusal } : importArchive(body)
      // A copy brings its own settings, language included.
      languageMayHaveChanged()
      return { ...result, state: snapshot(caller) }
    },

    apriQuaderno: async (body) => {
      const path = notebookFile(boundedText(body.id))
      if (!path) return { ok: false, errore: computerTexts().errors.saveThenOpen }
      const error = await shell.openPath(path)
      return error ? { ok: false, errore: computerTexts().errors.fileWontOpen } : { ok: true }
    },

    salvaAutomazione: (body, caller) => {
      const refusal = automationsLocked(caller)
        ? onlyWithCode()
        : saveAutomation({ ...body, id: boundedText(body.id, 80) || crypto.randomUUID() })
          ? ''
          : computerTexts().errors.automationInvalid
      return { ok: !refusal, errore: refusal || undefined, state: snapshot(caller) }
    },

    eliminaAutomazione: (body, caller) => {
      if (automationsLocked(caller)) return { ok: false, errore: onlyWithCode(), state: snapshot(caller) }
      deleteAutomation(boundedText(body.id))
      return { ok: true, state: snapshot(caller) }
    },

    // Trying one is like writing in the chat: allowed from the phone even without the code.
    provaAutomazione: (body, caller) => {
      const automation = getAutomations().find((item) => item.id === boundedText(body.id))
      const refusal = !automation ? computerTexts().errors.automationGone : replyInProgress() ? busyMessage() : ''
      const chatId = automation && !refusal ? runNow(automation) : undefined
      return { ok: !refusal, errore: refusal || undefined, chatId, state: snapshot(caller) }
    },

    // Prompts are only text the user will send: like writing in the chat, allowed from every device.
    salvaPrompt: (body, caller) => {
      const saved = savePrompt({ ...body, id: boundedText(body.id, 80) || crypto.randomUUID() })
      return {
        ok: Boolean(saved),
        errore: saved ? undefined : computerTexts().errors.promptInvalid,
        state: snapshot(caller)
      }
    },

    eliminaPrompt: (body, caller) => {
      deletePrompt(boundedText(body.id, 80))
      return { ok: true, state: snapshot(caller) }
    }
  }
  for (const name of MUTATING) operations[name] = notifying(operations[name])
  return operations
}
