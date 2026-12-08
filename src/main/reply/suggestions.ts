import { leggiCoda } from '../../shared/coda'
import { notaQuaderno } from '../../shared/quaderni'
import type { Conversation } from '../../shared/types'
import { askOnce } from '../ollama'
import { getConversation, getSettings, saveConversation } from '../store'
import type { Emit } from './running'
import { titleFrom } from './request'

const CODA = `Rispondi soltanto con un oggetto JSON, senza testo intorno.
Forma: {"memoria":[],"seguiti":[],"titolo":""}
memoria: zero, una o due frasi nuove e stabili sull'utente (dove vive, gusti, lavoro, progetti). Niente notizie, niente fatti del giorno, niente cose già scritte nella nota. Ogni frase sta in 140 caratteri. Se non c'è niente, array vuoto.
seguiti: tre messaggi brevi che l'utente potrebbe scrivere adesso per continuare, concreti, in italiano, massimo 90 caratteri. Non scrivere "dimmi di più".
titolo: di che cosa parla questo scambio, da 2 a 6 parole in italiano, senza virgolette e senza punto.`

export async function proponi(
  emit: Emit,
  conversation: Conversation,
  messageId: string,
  domanda: string,
  risposta: string,
  signal: AbortSignal
): Promise<void> {
  const vuota = { type: 'coda' as const, conversationId: conversation.id, messageId, seguiti: [], memoria: [] }
  if (signal.aborted || !risposta.trim()) {
    emit(vuota)
    return
  }
  try {
    const settings = getSettings()
    const nota = notaQuaderno(settings, conversation.quadernoId).trim().slice(0, 3000)
    const raw = await askOnce(
      settings,
      conversation.model,
      CODA,
      `Nota già salvata:\n${nota || '(vuota)'}\n\nMessaggio:\n${domanda.slice(0, 1000)}\n\nRisposta:\n${risposta.slice(0, 2500)}`,
      signal
    )
    if (signal.aborted) return
    const fresco = getConversation(conversation.id)
    const message = fresco?.messages.find((item) => item.id === messageId)
    const ultimo = fresco?.messages[fresco.messages.length - 1]
    if (!fresco || !message || ultimo?.id !== messageId) {
      emit(vuota)
      return
    }
    const coda = leggiCoda(raw)
    message.seguiti = coda.seguiti
    if (coda.memoria.length) message.memoria = { righe: coda.memoria, stato: 'proposta' }
    // Il titolo si sceglie al primo scambio e solo al posto di quello provvisorio: uno scritto a mano resta.
    const primo = fresco.messages[0]
    const provvisorio = titleFrom(primo.content || primo.documenti?.[0]?.nome || 'Foto')
    const titolo = fresco.messages.length === 2 && fresco.title === provvisorio ? coda.titolo : undefined
    if (titolo) fresco.title = titolo
    saveConversation(fresco)
    emit({ ...vuota, seguiti: coda.seguiti, memoria: coda.memoria, ...(titolo ? { titolo } : {}) })
  } catch {
    if (!signal.aborted) emit(vuota)
  }
}
