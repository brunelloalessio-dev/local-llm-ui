import { documentiDi } from './allegati'
import type { Conversation, Quaderno } from './types'

/** The first things to try, shown to who has just installed. */
export type ProvaId = 'domanda' | 'web' | 'foto' | 'documento' | 'quaderno' | 'telefono'

/** One entry of that list. */
export type Prova = {
  id: ProvaId
  titolo: string
  /** The request that ends up in the message box. */
  richiesta?: string
  /** Switches web search on. */
  web?: boolean
  /** What to do by hand. */
  aiuto?: string
}

/** The list, in the order shown. ! The ids tie each entry to `proveFatte`. */
export const PROVE: Prova[] = [
  { id: 'domanda', titolo: 'Fai una domanda', richiesta: 'Spiegami in tre righe cos’è un modello di intelligenza artificiale.' },
  { id: 'web', titolo: 'Cerca una notizia sul web', richiesta: 'Che notizie ci sono oggi in Italia? Dammi tre punti con le fonti.', web: true },
  { id: 'foto', titolo: 'Allega una foto', richiesta: 'Cosa vedi in questa foto?', aiuto: 'Premi + e scegli Foto, poi invia.' },
  { id: 'documento', titolo: 'Fai leggere un PDF', richiesta: 'Riassumi questo documento in cinque punti.', aiuto: 'Premi + e scegli Documento, poi invia.' },
  { id: 'quaderno', titolo: 'Salva una cosa da ricordare', aiuto: 'Nelle Impostazioni scrivi in «Cose da ricordare», poi Salva.' },
  { id: 'telefono', titolo: 'Metti Fioca sul telefono' }
]

/**
 * Which tries turn out to be done already, looking at chats and projects.
 * The phone one cannot be told from here.
 *
 * @param conversations All the chats.
 * @param quaderni All the projects.
 */
export function proveFatte(conversations: Conversation[], quaderni: Quaderno[]): ProvaId[] {
  const fatte = new Set<ProvaId>()
  for (const chat of conversations) {
    chat.messages.forEach((message, indice) => {
      // Only what got an answer counts.
      if (message.role !== 'assistant' || !message.content) return
      const domanda = chat.messages[indice - 1]
      fatte.add('domanda')
      if (message.traces?.some((passo) => passo.name === 'web_search')) fatte.add('web')
      if (domanda?.image) fatte.add('foto')
      if (documentiDi(domanda).length) fatte.add('documento')
    })
  }
  if (quaderni.some((quaderno) => quaderno.nota?.trim())) fatte.add('quaderno')
  return [...fatte]
}
