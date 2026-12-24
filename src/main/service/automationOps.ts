import type { Body, OperationName } from '../../shared/operations'
import { DIARY_ID, needsInput, opensSheet } from '../../shared/automations'
import { boundedText } from '../../shared/validate'
import { runNow } from '../automationRunner'
import { busyMessage, replyInProgress } from '../chat'
import { computerTexts } from '../language'
import { deleteAutomation, deletePrompt, getAutomations, recordUnseen, savePrompt, saveAutomation } from '../store'
import { automationsLocked, onlyWithCode, snapshot, type Caller, type Handler } from './common'

/**
 * The body of a save, with the watched folder as the computer has it when another device asks.
 * ! The permission to read a folder is given from the window only: a phone with the code can
 * ! change what an automation asks, never which folder it reads.
 *
 * @param body - what was received
 * @param caller - who is asking
 * @returns the automation to save, with its id
 */
function withOwnFolder(body: Body, caller: Caller) {
  const id = boundedText(body.id, 80) || crypto.randomUUID()
  if (!caller.remoto) return { ...body, id }
  const { folder: _asked, folderSeen: _seen, ...rest } = body
  const kept = getAutomations().find((item) => item.id === id)?.folder
  return { ...rest, id, ...(kept ? { folder: kept } : {}) }
}

/**
 * The operations on automations and saved prompts.
 *
 * @returns the handlers by operation name
 */
export function automationOps(): Partial<Record<OperationName, Handler>> {
  return {
    salvaAutomazione: (body, caller) => {
      // ! The page check still holding its «[…]» would run every day on nothing.
      const blank =
        body.id === 'pronta-pagina' && typeof body.richiesta === 'string' && needsInput({ richiesta: body.richiesta })
      const refusal = automationsLocked(caller)
        ? onlyWithCode()
        : blank
          ? computerTexts().errors.automationBlank
          : saveAutomation(withOwnFolder(body, caller))
            ? ''
            : computerTexts().errors.automationInvalid
      return { ok: !refusal, errore: refusal || undefined, state: snapshot(caller) }
    },

    eliminaAutomazione: (body, caller) => {
      if (automationsLocked(caller)) return { ok: false, errore: onlyWithCode(), state: snapshot(caller) }
      deleteAutomation(boundedText(body.id))
      return { ok: true, state: snapshot(caller) }
    },

    // It only says that the person has looked: allowed from every device, like reading.
    vistaAutomazione: (body, caller) => {
      recordUnseen(boundedText(body.id, 80), false)
      return { ok: true, state: snapshot(caller) }
    },

    // Trying one is like writing in the chat: allowed from the phone even without the code.
    provaAutomazione: (body, caller) => {
      const automation = getAutomations().find((item) => item.id === boundedText(body.id))
      // ! The morning sheet is not a chat: the window opens it by itself, another device cannot.
      const refusal = !automation
        ? computerTexts().errors.automationGone
        : opensSheet(automation.id)
          ? computerTexts()[automation.id === DIARY_ID ? 'diary' : 'morning'].onComputer
          : replyInProgress()
            ? busyMessage()
            : ''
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
}
