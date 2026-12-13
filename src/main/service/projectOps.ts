import type { OperationName } from '../../shared/operations'
import { projectsOf } from '../../shared/notebooks'
import { boundedText } from '../../shared/validate'
import { deleteConversation, getSettings, getState, updateSettings } from '../store'
import { replyInProgress, stopChat } from '../chat'
import { snapshot, type Handler } from './common'

/**
 * Renaming a project and deleting it, with or without its chats.
 *
 * @returns those handlers
 */
export function projectOps(): Partial<Record<OperationName, Handler>> {
  return {
    rinominaProgetto: (body, caller) => {
      const id = boundedText(body.id, 80)
      const name = boundedText(body.name, 80).replace(/\s+/g, ' ').trim()
      const { quaderni: notebooks } = getSettings()
      if (name && projectsOf(notebooks).some((project) => project.id === id)) {
        updateSettings({ quaderni: notebooks.map((item) => (item.id === id ? { ...item, nome: name } : item)) })
      }
      return snapshot(caller)
    },

    eliminaProgetto: (body, caller) => {
      const id = boundedText(body.id, 80)
      const { quaderni: notebooks } = getSettings()
      // ! The base project cannot go: it is where chats fall back to.
      if (!projectsOf(notebooks).some((project) => project.id === id)) return snapshot(caller)
      // The chats go through the same door as «Elimina»: seven days in the bin, then gone.
      if (body.withChats === true) {
        const going = getState().conversations.filter((item) => item.quadernoId === id && !item.repoId)
        // A reply being written in one of them stops, as with «Elimina» on a single chat.
        if (going.some((chat) => chat.id === replyInProgress()?.conversationId)) stopChat()
        for (const chat of going) deleteConversation(chat.id)
      }
      updateSettings({ quaderni: notebooks.filter((item) => item.id !== id) })
      return snapshot(caller)
    }
  }
}
