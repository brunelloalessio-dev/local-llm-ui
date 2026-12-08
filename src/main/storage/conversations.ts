import { confrontaChat } from '../../shared/archivio'
import { documentiDi } from '../../shared/allegati'
import { eRiassunto } from '../../shared/riassunto'
import { quadernoBase } from '../../shared/quaderni'
import type { Conversation } from '../../shared/types'
import { data } from './state'
import { persist } from './disk'
import { updateSettings, allineaQuaderni } from './preferences'

export function sortedConversations(): Conversation[] {
  return [...data.conversations].sort(confrontaChat)
}

export function getConversation(id: string): Conversation | null {
  return data.conversations.find((c) => c.id === id) ?? null
}

export function createConversation({ attiva = true, quadernoId = '' } = {}): Conversation {
  const now = Date.now()
  const conversation: Conversation = {
    id: crypto.randomUUID(),
    title: 'Nuova chat',
    mode: 'chat',
    model: data.settings.defaultModel,
    webSearch: true,
    // Senza indicazione vale la scelta salvata: la usano le pagine più vecchie sul telefono.
    quadernoId: data.settings.quaderni.some((quaderno) => quaderno.id === quadernoId) ? quadernoId : data.settings.quadernoId,
    createdAt: now,
    updatedAt: now,
    messages: [],
    transcript: []
  }
  data.conversations.unshift(conversation)
  if (attiva) data.activeId = conversation.id
  persist()
  return conversation
}

export function renameConversation(id: string, title: string): Conversation | null {
  const conversation = getConversation(id)
  if (!conversation) return null
  const cleaned = title.replace(/\s+/g, ' ').trim().slice(0, 80)
  conversation.title = cleaned || 'Nuova chat'
  conversation.updatedAt = Date.now()
  persist()
  return conversation
}

export function fissaConversazione(id: string, fissata: boolean): void {
  const conversation = getConversation(id)
  if (!conversation) return
  if (fissata) {
    const altre = data.conversations.filter((item) => item.fissata && item.id !== id)
    if (altre.length >= 2) return
    conversation.fissata = true
  } else {
    conversation.fissata = false
  }
  data.conversations.sort(confrontaChat)
  persist()
}

/** Le chat eliminate da quando Fioca è aperto: servono ad «Annulla» e non stanno su disco. */
const eliminate = new Map<string, Conversation>()

export function deleteConversation(id: string): string | null {
  const tolta = getConversation(id)
  if (tolta) eliminate.set(id, tolta)
  data.conversations = data.conversations.filter((c) => c.id !== id)
  if (data.activeId === id) {
    data.activeId = sortedConversations()[0]?.id ?? null
  }
  persist()
  return data.activeId
}

export function ripristinaConversazione(id: string): void {
  const chat = eliminate.get(id)
  if (!chat || getConversation(id)) return
  eliminate.delete(id)
  // Nel frattempo il progetto può essere sparito, o le due fissate possono essere altre.
  if (!data.settings.quaderni.some((quaderno) => quaderno.id === chat.quadernoId)) {
    chat.quadernoId = quadernoBase(data.settings.quaderni).id
  }
  if (data.conversations.filter((item) => item.fissata).length >= 2) chat.fissata = false
  data.conversations.push(chat)
  data.conversations.sort(confrontaChat)
  persist()
}

export function rewindLastTurn(id: string): {
  text: string
  image: string | null
  documento: Conversation['messages'][number]['documento'] | null
  documenti: NonNullable<Conversation['messages'][number]['documenti']>
} | null {
  const conversation = getConversation(id)
  if (!conversation) return null
  let userIndex = -1
  for (let i = conversation.messages.length - 1; i >= 0; i -= 1) {
    if (conversation.messages[i].role === 'user') {
      userIndex = i
      break
    }
  }
  if (userIndex < 0) return null
  const text = conversation.messages[userIndex].content
  const image = conversation.messages[userIndex].image ?? null
  const documenti = documentiDi(conversation.messages[userIndex])
  const documento = documenti[0] ?? null
  conversation.messages = conversation.messages.slice(0, userIndex)
  // L'ultimo turno di chi scrive, saltando i solleciti. Dopo Compatta può non
  // esserci più: allora il contesto resta com'è, altrimenti si svuoterebbe.
  for (let i = conversation.transcript.length - 1; i >= 0; i -= 1) {
    const message = conversation.transcript[i]
    if (message.role !== 'user' || message.hidden || eRiassunto(message, i)) continue
    conversation.transcript = conversation.transcript.slice(0, i)
    break
  }
  if (conversation.messages.length === 0) {
    conversation.title = 'Nuova chat'
    conversation.transcript = []
  }
  conversation.contestoCompatto = conversation.transcript.some(eRiassunto)
  delete conversation.contestoToken
  saveConversation(conversation)
  return { text, image, documento, documenti }
}

export function decidiMemoria(conversationId: string, messageId: string, tieni: boolean): void {
  const conversation = getConversation(conversationId)
  const message = conversation?.messages.find((item) => item.id === messageId)
  if (!conversation || !message?.memoria || message.memoria.stato !== 'proposta') return
  if (tieni) {
    allineaQuaderni()
    const id = conversation.quadernoId || data.settings.quadernoId
    const quaderni = data.settings.quaderni.map((quaderno) => {
      if (quaderno.id !== id) return quaderno
      const nuove = message.memoria!.righe.filter((riga) => riga && !quaderno.nota.toLowerCase().includes(riga.toLowerCase()))
      return { ...quaderno, nota: [quaderno.nota.trim(), ...nuove].filter(Boolean).join('\n') }
    })
    updateSettings({ quaderni })
  }
  message.memoria = { ...message.memoria, stato: tieni ? 'tenuta' : 'scartata' }
  saveConversation(conversation)
}

export function setActive(id: string | null): void {
  data.activeId = id
  persist()
}

export function saveConversation(conversation: Conversation): void {
  const index = data.conversations.findIndex((c) => c.id === conversation.id)
  conversation.updatedAt = Date.now()
  // Un lavoro finito dopo «Elimina» non deve far ricomparire la chat.
  if (index === -1 && eliminate.has(conversation.id)) return
  if (index === -1) data.conversations.unshift(conversation)
  else data.conversations[index] = conversation
  persist()
}
