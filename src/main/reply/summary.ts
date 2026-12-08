import { powerSaveBlocker } from 'electron'
import { dividi, grandezzaParte, spazioDocumenti } from '../../shared/documenti'
import { testoPerRiassunto, turniDalRiassunto } from '../../shared/riassunto'
import type { Settings } from '../../shared/types'
import { askOnce } from '../ollama'
import { getConversation, getSettings, saveConversation } from '../store'
import { staScrivendo } from './running'

/** Compatta in corso: Stop ferma anche quello. */
export let riassumendo: AbortController | null = null

const RIASSUNTO = `Riassumi la chat in italiano, così un assistente può continuare senza i messaggi originali.
Tieni decisioni, fatti, nomi, numeri e il contenuto utile dei documenti.
Niente preamboli e niente elenchi di fonti.`

/** Una chat che non entra intera si riassume a parti: nessuna resta fuori. */
async function riassumi(
  settings: Settings,
  model: string,
  testo: string,
  signal: AbortSignal,
  avanzamento: (testo: string) => void
): Promise<string> {
  const parti = dividi(testo, grandezzaParte(spazioDocumenti(settings.numCtx, settings.provider === 'openai')))
  const perParte = Math.max(600, Math.min(2000, Math.floor(4000 / parti.length)))
  const riassunti: string[] = []
  for (const [indice, parte] of parti.entries()) {
    signal.throwIfAborted()
    const piu = parti.length > 1
    if (piu) avanzamento(`Riassumo la chat: parte ${indice + 1} di ${parti.length}…`)
    const raw = await askOnce(
      settings,
      model,
      `${RIASSUNTO} Massimo ${perParte} caratteri.`,
      piu ? `Parte ${indice + 1} di ${parti.length} della chat:\n\n${parte}` : parte,
      AbortSignal.any([signal, AbortSignal.timeout(180_000)])
    )
    const pulito = raw.replace(/\s+\n/g, '\n').trim().slice(0, perParte * 2)
    if (!pulito) throw new Error('Il modello non ha scritto il riassunto. Controlla che risponda e riprova.')
    riassunti.push(pulito)
  }
  return riassunti.join('\n\n')
}

/** Sostituisce il contesto del modello con un riassunto. I messaggi in chat restano. */
export async function compattaConversazione(
  id: string,
  avanzamento: (testo: string) => void = () => {}
): Promise<{ ok: true } | { ok: false; errore: string }> {
  if (staScrivendo()) return { ok: false, errore: 'Aspetta che finisca la risposta.' }
  if (riassumendo) return { ok: false, errore: 'Sto già riassumendo una chat.' }
  const conversation = getConversation(id)
  if (!conversation || conversation.messages.length < 2) {
    return { ok: false, errore: 'Servono almeno un paio di messaggi.' }
  }
  const turni = conversation.transcript
  const quanti = turni.length
  const testo = testoPerRiassunto(turni)
  if (testo.length < 40) return { ok: false, errore: 'C’è poco da riassumere.' }
  const settings = getSettings()
  const controller = new AbortController()
  riassumendo = controller
  const sveglio = powerSaveBlocker?.start('prevent-app-suspension')
  let riassunto = ''
  try {
    riassunto = await riassumi(settings, conversation.model || settings.defaultModel, testo, controller.signal, avanzamento)
  } catch (error) {
    if (controller.signal.aborted) return { ok: false, errore: 'Riassunto interrotto.' }
    const message = error instanceof Error ? error.message : ''
    return { ok: false, errore: message || 'Non riesco a riassumere adesso.' }
  } finally {
    riassumendo = null
    if (sveglio !== undefined) powerSaveBlocker.stop(sveglio)
  }
  const fresco = getConversation(id)
  if (!fresco) return { ok: false, errore: 'Chat non trovata.' }
  // Un messaggio arrivato intanto da un altro dispositivo non deve sparire dal contesto.
  if (fresco.transcript !== turni || fresco.transcript.length !== quanti) {
    return { ok: false, errore: 'Intanto la chat è cambiata. Riprova.' }
  }
  fresco.transcript = turniDalRiassunto(riassunto)
  fresco.contestoCompatto = true
  delete fresco.contestoToken
  saveConversation(fresco)
  return { ok: true }
}
