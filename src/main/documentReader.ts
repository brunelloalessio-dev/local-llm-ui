import { splitIntoParts, partSize } from '../shared/documentParts'
import type { Attachment, Settings } from '../shared/types'
import { askOnce } from './ollama'
import { computerTexts } from './language'

/** Prompt for taking notes on one part of a long document. */
const NOTES_PROMPT = `Stai leggendo un documento lungo, una parte alla volta.
Scrivi, nella lingua della richiesta dell'utente, appunti fedeli su questa parte: fatti, nomi, numeri, date e decisioni, prima di tutto quelli utili alla richiesta dell'utente.
Niente preamboli e niente commenti. Non aggiungere cose che nel testo non ci sono. Se la parte non dice niente di utile, scrivi solo «niente».
Se nel testo c'è [pagina N], negli appunti scrivi quel numero accanto al fatto. Non scrivere un numero di pagina che nel testo non c'è.`

/**
 * Reads a document that does not fit the context in parts: for each one the model takes
 * notes about the request, and the final answer starts from those.
 *
 * @param settings - the model server
 * @param model - the model that reads
 * @param requestText - what the user asked
 * @param documents - the attachments
 * @param budget - characters available for documents
 * @param signal - aborts the reading
 * @param onProgress - receives progress messages
 * @param reason - read with the model reasoning first. Off: with gemma4 it found as many facts and took six
 *   times longer (50 s against 280 s on a 120,000-character contract, 15/12/2026), so only the trial turns it on
 * @returns the text to give the model in place of the documents
 * @throws if aborted, or if the model writes nothing for a part
 */
export async function readInParts(
  settings: Settings,
  model: string,
  requestText: string,
  documents: Attachment[],
  budget: number,
  signal: AbortSignal,
  onProgress: (text: string) => void,
  reason = false
): Promise<string> {
  // A short document next to a long one stays whole.
  const keptWhole = (doc: Attachment) => documents.length > 1 && doc.testo.length <= budget * 0.3
  const jobs = documents.map((doc) => ({
    doc,
    parti: keptWhole(doc) ? [] : splitIntoParts(doc.testo, partSize(budget))
  }))
  const total = jobs.reduce((n, job) => n + job.parti.length, 0)
  const perPart = Math.max(500, Math.min(3000, Math.floor((budget * 0.7) / Math.max(1, total))))
  const blocks: string[] = []
  let readCount = 0

  for (const { doc, parti: parts } of jobs) {
    if (!parts.length) {
      blocks.push(`Documento «${doc.nome}»:\n${doc.testo}`)
      continue
    }
    const notes: string[] = []
    for (const [index, part] of parts.entries()) {
      signal.throwIfAborted()
      readCount += 1
      onProgress(computerTexts().activity.documentPart(readCount, total))
      const note = await askOnce(
        settings,
        model,
        `${NOTES_PROMPT}\nMassimo ${perPart} caratteri.`,
        `Richiesta dell'utente: ${requestText.slice(0, 1000)}\n\nParte ${index + 1} di ${parts.length} di «${doc.nome}»:\n${part}`,
        signal,
        undefined,
        reason
      )
      if (!note.trim()) throw new Error(computerTexts().errors.cannotReadInParts)
      notes.push(`[Parte ${index + 1}]\n${note.trim().slice(0, perPart)}`)
    }
    const cutNotice = doc.tagliato ? '\nIl documento continuava ancora: la fine non è stata letta.' : ''
    blocks.push(
      `Il documento «${doc.nome}» è lungo ed è stato letto in ${parts.length} parti. Questi sono gli appunti: rispondi usando solo questi, e se manca un dettaglio dillo.${cutNotice}\n\n${notes.join('\n\n')}`
    )
  }
  return [requestText, ...blocks].join('\n\n')
}
