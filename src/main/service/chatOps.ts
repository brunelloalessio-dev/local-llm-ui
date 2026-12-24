import type { OperationName } from '../../shared/operations'
import { readChatTag } from '../../shared/chatTag'
import { wroteLast } from '../../shared/automationGroups'
import { knownMode, receivedAsk } from '../../shared/requests'
import { askFioca } from '../ask'
import { drawDecisions } from '../decisions'
import { MODEL_NAME_MAX, QUOTE_MAX } from '../../shared/limits'
import { keepSideChat, startSideChat } from '../sideChat'
import { redoPassage } from '../passageRedo'
import { trashLines } from '../../shared/trash'
import { boundedText } from '../../shared/validate'
import { FEEDBACK_REASONS } from '../../shared/feedback'
import { compactConversation, continueFromHere, replyInProgress, stopChat } from '../chat'
import { publish } from '../eventStream'
import { forgetChatMeaning } from '../semanticSearch'
import { eraseFromCopies } from '../storage/eraseCopies'
import { sweepRecordings } from '../storage/recordings'
import { decideProposal } from '../proposalDecision'
import {
  createConversation,
  decideMemory,
  rateReply,
  bookmarkMessage,
  keepVersion,
  deleteConversation,
  forkConversation,
  mergeConversations,
  getAutomations,
  getConversation,
  getSettings,
  pinConversation,
  tagConversation,
  renameConversation,
  restoreConversation,
  eraseFromTrash,
  eraseConversation,
  emptyTrash,
  getState,
  rewindLastTurn,
  saveConversation,
  recordUnseen,
  setActive,
  updateSettings
} from '../store'
import { bundlesSettled } from '../bundleDecision'
import { cardOps } from './cardOps'
import { listOps } from './listOps'
import { projectOps } from './projectOps'
import { automationsLocked, onlyWithCode, snapshot, type Handler } from './common'

/**
 * Creating, renaming, deleting, restoring, pinning, forking and rewinding a chat.
 *
 * @returns those handlers
 */
function chatStoreOps(): Partial<Record<OperationName, Handler>> {
  return {
    createConversation: (body, caller) => {
      createConversation({ quadernoId: boundedText(body.quadernoId, 80) })
      return snapshot(caller)
    },

    creaChatTemporanea: (_body, caller) => {
      createConversation({ temporary: true })
      return snapshot(caller)
    },

    // One question from the shortcut. A bad text never reaches the model.
    chiedi: (body) => askFioca(receivedAsk(body)),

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

    // Everything of one chat goes: list, bin, index of the search by meaning and the copies on this computer.
    cancellaChat: (body, caller) => {
      const id = boundedText(body.id)
      if (replyInProgress()?.conversationId === id) stopChat()
      // Once before, to note which recordings are of this chat; once after, to delete them.
      sweepRecordings()
      eraseConversation(id)
      sweepRecordings()
      forgetChatMeaning(id)
      // ! After the save: saving makes the copy of the day, and that copy still holds the chat.
      const copies = eraseFromCopies(id)
      return { state: snapshot(caller), cleaned: copies.cleaned, skipped: copies.skipped }
    },

    unisciChat: (body, caller) => {
      const target = boundedText(body.id)
      const source = boundedText(body.sourceId)
      // Not while either is being answered: the text still coming in would be lost.
      const busy = replyInProgress()?.conversationId
      if (busy !== target && busy !== source) mergeConversations(target, source)
      return snapshot(caller)
    },

    leggiCestino: () => trashLines(getState().trash ?? []),

    eliminaDalCestino: (body) => {
      eraseFromTrash(boundedText(body.id))
      return trashLines(getState().trash ?? [])
    },

    svuotaCestino: () => {
      emptyTrash()
      return []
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

    rewindLastTurn: async (body, caller) => {
      await bundlesSettled()
      const result = rewindLastTurn(boundedText(body.id))
      return {
        text: result?.text ?? null,
        image: result?.image ?? null,
        images: result?.images ?? [],
        documento: result?.documento ?? null,
        documenti: result?.documenti ?? [],
        procedure: result?.procedure,
        state: snapshot(caller)
      }
    }
  }
}

/**
 * Marking a reply: the vote, the version kept and the bookmark.
 *
 * @returns those handlers
 */
function replyMarkOps(): Partial<Record<OperationName, Handler>> {
  return {
    valutaRisposta: (body, caller) => {
      const vote = body.vote === 'good' || body.vote === 'bad' ? body.vote : 'none'
      const reason = FEEDBACK_REASONS.find((known) => known === body.reason)
      rateReply(boundedText(body.conversationId), boundedText(body.messageId), vote, reason)
      return snapshot(caller)
    },

    tieniVersione: (body, caller) => {
      // Only a whole number: anything else changes nothing.
      // Not while the answer is being written: the swap would meet the text that is still coming in.
      const chatId = boundedText(body.conversationId)
      if (
        typeof body.index === 'number' &&
        Number.isInteger(body.index) &&
        replyInProgress()?.conversationId !== chatId
      )
        keepVersion(chatId, boundedText(body.messageId), body.index)
      return snapshot(caller)
    },

    rifaiPezzo: async (body, caller) => {
      const chatId = boundedText(body.conversationId)
      // Not while the chat is answering: the answer may still be written.
      if (replyInProgress()?.conversationId === chatId) return { ok: false, reason: 'busy' }
      // ! The answers of a coding chat go back to the model: from the phone only with the access code.
      if (getConversation(chatId)?.repoId && caller.remoto && !getSettings().richiediCodice)
        return { ok: false, reason: 'busy' }
      const result = await redoPassage(chatId, boundedText(body.messageId), boundedText(body.passage, QUOTE_MAX))
      return result.ok ? { ...result, state: snapshot(caller) } : result
    },

    segnaMessaggio: (body, caller) => {
      // Only a real true: the string "false" must not count as a bookmark.
      bookmarkMessage(boundedText(body.conversationId), boundedText(body.messageId), body.starred === true)
      return snapshot(caller)
    }
  }
}

/**
 * Shortening a chat, deciding a proposal, and changing which chat is open or how it is answered.
 *
 * @returns those handlers
 */
function chatAnswerOps(): Partial<Record<OperationName, Handler>> {
  return {
    continuaDaQui: async (body, caller) => {
      const id = boundedText(body.id)
      const result = await continueFromHere(id, boundedText(body.messageId, 80), (text) =>
        publish({ type: 'activity', conversationId: id, text })
      )
      return { ...result, state: snapshot(caller) }
    },

    compattaChat: async (body, caller) => {
      const id = boundedText(body.id)
      const result = await compactConversation(id, (text) => publish({ type: 'activity', conversationId: id, text }))
      return { ...result, state: snapshot(caller) }
    },

    estraiDecisioni: async (body, caller) => {
      const result = await drawDecisions(boundedText(body.id))
      return { ...result, state: snapshot(caller) }
    },

    decidiMemoria: (body, caller) => {
      // Only a real yes or no: the string "false" must not count as yes.
      // ! The notes of a repository go into every coding prompt: from the phone only with the access code.
      const chat = getConversation(boundedText(body.conversationId))
      if (chat?.repoId && caller.remoto && !getSettings().richiediCodice) return snapshot(caller)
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
      const opened = getConversation(id)
      if (opened) setActive(id)
      // The answer of an automation, once opened from anywhere, waits no more.
      if (opened?.automationId) {
        // ! Only its last one: yesterday's chat says nothing of today's answer, nor of a run that was missed.
        const automation = getAutomations().find((one) => one.id === opened.automationId)
        // The other screens show how many wait: only then they are told.
        if (automation && wroteLast(automation, id) && recordUnseen(opened.automationId, false))
          publish({ type: 'cambiato' })
      } else if (body.id === '' || body.id == null) setActive(null)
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
      if (conversation.repoId) {
        // ! The phone may switch Plan on but not off: leaving it is a step towards writing.
        if (typeof body.codingPlan === 'boolean' && (body.codingPlan || !caller.remoto))
          conversation.codingPlan = body.codingPlan
        // ! Commits are made by the computer on its own: only its window switches them on.
        if (typeof body.codingCommit === 'boolean' && !caller.remoto) conversation.codingCommit = body.codingCommit
      }
      if (getSettings().quaderni.some((notebook) => notebook.id === body.quadernoId)) {
        conversation.quadernoId = String(body.quadernoId)
      }
      // A colour alone is not a change of the chat: it must not bring it to the top of the list.
      if (Object.keys(body).some((key) => key !== 'id' && key !== 'tag')) saveConversation(conversation)
      // Only the two known answers count: a wrong value from the network changes nothing.
      if (body.tag === 'none') tagConversation(conversation.id, undefined)
      else if (readChatTag(body.tag)) tagConversation(conversation.id, readChatTag(body.tag))
      return snapshot(caller)
    }
  }
}

/**
 * «Ask on the side»: a temporary chat about one answer, in full view or beside the chat, and keeping it.
 *
 * @returns those handlers
 */
function sideChatOps(): Partial<Record<OperationName, Handler>> {
  return {
    // A question about one answer, in a temporary chat that leaves the original alone.
    chiediAMargine: (body, caller) => {
      startSideChat(boundedText(body.id), boundedText(body.messageId, 80))
      return snapshot(caller)
    },

    // The same, in a panel beside the chat: the original stays open.
    apriMargine: (body, caller) => {
      startSideChat(boundedText(body.id), boundedText(body.messageId, 80), true)
      return snapshot(caller)
    },

    // The side chat becomes an ordinary chat and opens.
    tieniMargine: (body, caller) => {
      const id = boundedText(body.id)
      // Not while it is being answered: the answer still coming in would land in a chat already saved and renamed.
      if (replyInProgress()?.conversationId !== id) keepSideChat(id)
      return snapshot(caller)
    }
  }
}

/**
 * The operations on one chat: create, rename, delete, pin, fork, rewind, compact and decisions.
 *
 * @returns the handlers by operation name
 */
export function chatOps(): Partial<Record<OperationName, Handler>> {
  return {
    ...chatStoreOps(),
    ...sideChatOps(),
    ...chatAnswerOps(),
    ...replyMarkOps(),
    ...projectOps(),
    ...cardOps(),
    ...listOps()
  }
}
