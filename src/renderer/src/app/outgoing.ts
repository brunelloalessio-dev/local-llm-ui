import { withAttachments, withPhotos } from '../../../shared/attachments'
import { linguaDa, TESTI } from '../../../shared/lingue/index'
import { MAX_PHOTOS, REPLY_VERSIONS_MAX } from '../../../shared/limits'
import type { Attachment, Conversation, Mode, PersistedState, ReplyVersion, UiMessage } from '../../../shared/types'
import { attachFromComputer } from '../computerAttachments'

/**
 * Reads the files named in a message, on the computer that shows the window.
 * Nothing is read when that bridge is missing: the lists come back as they were.
 *
 * @param reading True while a read is already going, so a second Enter does not start another.
 * @param content The message, which may name files.
 * @param attached Photos already attached.
 * @param docs Documents already attached.
 * @param base Chats and settings, for the model that will see the files.
 * @param setHint Where an error is shown, next to the message box.
 * @returns The lists to send, or null when sending must stop.
 */
export async function absorbNamedFiles(
  reading: { current: boolean },
  content: string,
  attached: string[],
  docs: Attachment[],
  base: PersistedState,
  setHint: (hint: string) => void
): Promise<{ attached: string[]; docs: Attachment[] } | null> {
  if (!window.lume.guardaPercorsi) return { attached, docs }
  if (reading.current) return null
  reading.current = true
  try {
    const already = { documenti: docs.map((doc) => doc.nome), foto: attached.length >= MAX_PHOTOS }
    const modelName = base.conversations.find((item) => item.id === base.activeId)?.model || base.settings.defaultModel
    const inspected = await window.lume.guardaPercorsi(content, already, modelName, base.activeId ?? '')
    if (inspected.esito === 'annulla') return null
    if (inspected.esito === 'errore') {
      setHint(inspected.errore)
      return null
    }
    if (inspected.esito === 'letti') {
      const merged = await attachFromComputer(
        inspected.elementi,
        attached,
        docs,
        TESTI[linguaDa(base.settings.lingua, navigator.language)].allegati
      )
      return { attached: merged.foto, docs: merged.documenti }
    }
    return { attached, docs }
  } catch (error) {
    setHint(error instanceof Error ? error.message : 'Non riesco a leggere quel file.')
    return null
  } finally {
    reading.current = false
  }
}

/** What one send adds to the chat on screen, before the computer has answered. */
export type OutgoingTurn = {
  source?: PersistedState
  conversation: Conversation
  conversationId: string
  mode: Mode
  model: string
  webSearch: boolean
  content: string
  docs: Attachment[]
  userId: string
  assistantId: string
  attached: string[]
  versions?: ReplyVersion[]
  /** The procedure the message follows, shown under it. */
  procedure?: UiMessage['procedure']
}

/**
 * The chats with the new question and an empty answer under it.
 * A chat created a moment ago is put in front when the screen has not caught up yet.
 *
 * @param current What the screen shows now.
 * @param turn The question being sent.
 * @returns The next state, or the current one when there is nothing to update.
 */
export function withOutgoing(current: PersistedState | null, turn: OutgoingTurn): PersistedState | null {
  const origin = turn.source ?? current
  if (!origin) return current
  const exists = origin.conversations.some((item) => item.id === turn.conversationId)
  const list = exists ? origin.conversations : [turn.conversation, ...origin.conversations]
  const language = TESTI[linguaDa(origin.settings.lingua, navigator.language)]
  return {
    ...(current ?? origin),
    settings: origin.settings,
    activeId: turn.conversationId,
    conversations: list.map((item) =>
      item.id === turn.conversationId
        ? {
            ...item,
            mode: turn.mode,
            model: turn.model,
            webSearch: turn.webSearch,
            title:
              item.title === 'Nuova chat'
                ? (turn.content || turn.docs[0]?.nome || language.computer.photoTitle)
                    .replace(/\s+/g, ' ')
                    .trim()
                    .slice(0, 48)
                : item.title,
            messages: [
              ...item.messages,
              {
                id: turn.userId,
                role: 'user' as const,
                at: Date.now(),
                content: turn.content,
                ...withPhotos(turn.attached),
                ...withAttachments(turn.docs),
                ...(turn.procedure ? { procedure: turn.procedure } : {})
              },
              {
                id: turn.assistantId,
                role: 'assistant' as const,
                at: Date.now(),
                content: '',
                traces: [],
                modello: turn.model,
                versioni: turn.versions?.length ? turn.versions : undefined
              }
            ]
          }
        : item
    )
  }
}

/**
 * The answers a redo keeps: the ones already kept, then the one on screen, at most two.
 *
 * @param messages The chat as shown.
 * @returns The earlier answers to store on the new one.
 */
export function keptReplies(messages: UiMessage[]): ReplyVersion[] {
  const lastReply = [...messages].reverse().find((message) => message.role === 'assistant')
  return [
    ...(lastReply?.versioni || []),
    lastReply && (lastReply.content || lastReply.error)
      ? {
          content: lastReply.content,
          thinking: lastReply.thinking,
          traces: lastReply.traces,
          plan: lastReply.plan,
          ragionato: lastReply.ragionato,
          error: lastReply.error,
          modello: lastReply.modello,
          translatedTo: lastReply.translatedTo,
          unwritten: lastReply.unwritten,
          unchecked: lastReply.unchecked
        }
      : null
  ]
    .filter((item): item is ReplyVersion => Boolean(item && (item.content || item.error)))
    .slice(-REPLY_VERSIONS_MAX)
}
