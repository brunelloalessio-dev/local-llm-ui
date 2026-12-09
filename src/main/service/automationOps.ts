import type { OperationName } from '../../shared/operations'
import { boundedText } from '../../shared/validate'
import { runNow } from '../automationRunner'
import { busyMessage, replyInProgress } from '../chat'
import { computerTexts } from '../language'
import { deleteAutomation, deletePrompt, getAutomations, savePrompt, saveAutomation } from '../store'
import { automationsLocked, onlyWithCode, snapshot, type Handler } from './common'

/**
 * The operations on automations and saved prompts.
 *
 * @returns the handlers by operation name
 */
export function automationOps(): Partial<Record<OperationName, Handler>> {
  return {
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
}
