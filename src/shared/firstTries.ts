import { attachmentsOf } from './attachments'
import type { Conversation, Notebook } from './types'

/** The first things to try, shown to who has just installed. */
export type FirstTryId = 'domanda' | 'web' | 'foto' | 'documento' | 'quaderno' | 'telefono'

/** One entry of that list. */
export type FirstTry = {
  id: FirstTryId
  titolo: string
  /** The request that ends up in the message box. */
  richiesta?: string
  /** Switches web search on. */
  web?: boolean
  /** What to do by hand. */
  aiuto?: string
}

/** The list, in the order shown. ! The ids tie each entry to `completedTries`. */
export const FIRST_TRIES: FirstTry[] = [
  {
    id: 'domanda',
    titolo: 'Fai una domanda',
    richiesta: 'Spiegami in tre righe cos’è un modello di intelligenza artificiale.'
  },
  {
    id: 'web',
    titolo: 'Cerca una notizia sul web',
    richiesta: 'Che notizie ci sono oggi in Italia? Dammi tre punti con le fonti.',
    web: true
  },
  {
    id: 'foto',
    titolo: 'Allega una foto',
    richiesta: 'Cosa vedi in questa foto?',
    aiuto: 'Premi + e scegli Foto, poi invia.'
  },
  {
    id: 'documento',
    titolo: 'Fai leggere un PDF',
    richiesta: 'Riassumi questo documento in cinque punti.',
    aiuto: 'Premi + e scegli Documento, poi invia.'
  },
  {
    id: 'quaderno',
    titolo: 'Salva una cosa da ricordare',
    aiuto: 'Nelle Impostazioni scrivi in «Cose da ricordare», poi Salva.'
  },
  { id: 'telefono', titolo: 'Metti Fioca sul telefono' }
]

/**
 * Which tries turn out to be done already, looking at chats and projects.
 * The phone one cannot be told from here.
 *
 * @param conversations All the chats.
 * @param notebooks All the projects.
 */
export function completedTries(conversations: Conversation[], notebooks: Notebook[]): FirstTryId[] {
  const done = new Set<FirstTryId>()
  for (const chat of conversations) {
    chat.messages.forEach((message, index) => {
      // Only what got an answer counts.
      if (message.role !== 'assistant' || !message.content) return
      const question = chat.messages[index - 1]
      done.add('domanda')
      if (message.traces?.some((trace) => trace.name === 'web_search')) done.add('web')
      if (question?.image) done.add('foto')
      if (attachmentsOf(question).length) done.add('documento')
    })
  }
  if (notebooks.some((notebook) => notebook.nota?.trim())) done.add('quaderno')
  return [...done]
}
