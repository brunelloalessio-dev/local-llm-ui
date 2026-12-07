import { documentiDi } from './allegati'
import type { Conversation, Quaderno } from './types'

export type ProvaId = 'domanda' | 'web' | 'foto' | 'documento' | 'quaderno' | 'telefono'

export type Prova = {
  id: ProvaId
  titolo: string
  /** La richiesta che finisce nel riquadro. */
  richiesta?: string
  web?: boolean
  aiuto?: string
}

export const PROVE: Prova[] = [
  { id: 'domanda', titolo: 'Fai una domanda', richiesta: 'Spiegami in tre righe cos’è un modello di intelligenza artificiale.' },
  { id: 'web', titolo: 'Cerca una notizia sul web', richiesta: 'Che notizie ci sono oggi in Italia? Dammi tre punti con le fonti.', web: true },
  { id: 'foto', titolo: 'Allega una foto', richiesta: 'Cosa vedi in questa foto?', aiuto: 'Premi + e scegli Foto, poi invia.' },
  { id: 'documento', titolo: 'Fai leggere un PDF', richiesta: 'Riassumi questo documento in cinque punti.', aiuto: 'Premi + e scegli Documento, poi invia.' },
  { id: 'quaderno', titolo: 'Salva una cosa in un quaderno', aiuto: 'Nelle Impostazioni scrivi in «Cose da ricordare», poi Salva.' },
  { id: 'telefono', titolo: 'Metti Lume sul telefono' }
]

/** Quali prove risultano già fatte guardando le chat e i quaderni. */
export function proveFatte(conversations: Conversation[], quaderni: Quaderno[]): ProvaId[] {
  const fatte = new Set<ProvaId>()
  for (const chat of conversations) {
    chat.messages.forEach((message, indice) => {
      // Conta solo ciò che ha avuto risposta.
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
