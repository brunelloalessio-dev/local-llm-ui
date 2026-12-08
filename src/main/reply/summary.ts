import { powerSaveBlocker } from 'electron'
import { splitIntoParts, partSize, documentBudget } from '../../shared/documentParts'
import { testoPerRiassunto, turniDalRiassunto } from '../../shared/riassunto'
import type { Settings } from '../../shared/types'
import { askOnce } from '../ollama'
import { getConversation, getSettings, saveConversation } from '../store'
import { staScrivendo } from './running'

/** The compaction in progress: Stop aborts it too. */
export let riassumendo: AbortController | null = null

/** Prompt that turns a chat into a summary the model can carry on from. */
const RIASSUNTO = `Riassumi la chat in italiano, così un assistente può continuare senza i messaggi originali.
Tieni decisioni, fatti, nomi, numeri e il contenuto utile dei documenti.
Niente preamboli e niente elenchi di fonti.`

/**
 * Summarises a text. A chat too big to fit whole is summarised in parts, so none is left out.
 *
 * @param settings - the model server and context size
 * @param model - the model that writes the summary
 * @param testo - the chat as plain text
 * @param signal - aborts the work
 * @param avanzamento - receives progress messages when there are several parts
 * @returns the part summaries joined together
 * @throws if aborted, or if the model writes nothing
 */
async function riassumi(
  settings: Settings,
  model: string,
  testo: string,
  signal: AbortSignal,
  avanzamento: (testo: string) => void
): Promise<string> {
  const parti = splitIntoParts(testo, partSize(documentBudget(settings.numCtx, settings.provider === 'openai')))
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

/**
 * Replaces the model's context with a summary. The messages shown in the chat stay.
 *
 * @param id - the chat to compact
 * @param avanzamento - receives progress messages
 * @returns `ok`, or the reason in words the user can read
 */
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
  // A message that arrived meanwhile from another device must not vanish from the context.
  if (fresco.transcript !== turni || fresco.transcript.length !== quanti) {
    return { ok: false, errore: 'Intanto la chat è cambiata. Riprova.' }
  }
  fresco.transcript = turniDalRiassunto(riassunto)
  fresco.contestoCompatto = true
  delete fresco.contestoToken
  saveConversation(fresco)
  return { ok: true }
}
