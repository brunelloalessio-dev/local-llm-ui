// «Ho comprato la lavatrice» with the photo of the receipt: Fioca reads the day and the total and puts a card under the
// answer. Nothing is kept until its click, and no tool is added.
import { LEGAL_MONTHS, readReceipt, savesWarranty, thingBought } from '../../shared/warranty'
import { WARRANTY_TEXT_MAX } from '../../shared/limits'
import { cardsOfBefore } from '../storage/cardsTakenBack'
import { readPhotoText } from '../visionText'
import type { Live } from './live'

/** What the model has to know: the card is there, and it only has to say so. */
const NOTE =
  '\n\n[Nota di Fioca, non dell’utente] Sotto la risposta c’è già una scheda con cosa ha comprato, data, importo e garanzia, ' +
  'da correggere. NON è ancora salvata: la salva l’utente premendo «Metti nel progetto». Rispondi con una o due frasi che lo ' +
  'invitano a controllare la scheda e a premere quel tasto (se chiede anche altro, rispondi prima a quello), senza dire di aver registrato o salvato qualcosa, e senza ' +
  'tabelle, blocchi o strumenti.'
const NO_DAY = ' La data non si legge: chiedi quando l’ha comprata, da scrivere sulla scheda.'

/**
 * Puts the card of a warranty on the answer, when the message asks for it and comes with a photo or a document.
 *
 * ! Before `photosAsText`, which may take the photos away. On Windows nothing reads a photo: day and total stay empty.
 *
 * @param live - the reply
 */
export async function warrantyFirst(live: Live): Promise<void> {
  const { request, conversation, documents, userTurn, draft } = live
  const photos = userTurn.images ?? []
  if (request.mode !== 'chat' || request.unattended || conversation.automatic) return
  const before = cardsOfBefore(conversation.id, request.text).warranty
  if (before) {
    draft.warranty = before
    if (before.state === 'proposed' && !request.rewrite) userTurn.content += NOTE + (before.day ? '' : NO_DAY)
    return
  }
  if (request.rewrite) return
  if (!photos.length && !documents.length) return
  // The words of the message come first: a photo is read only when they may ask for this.
  if (!savesWarranty(request.text, 'scontrino')) return
  const read = photos.length ? await readPhotoText(photos) : []
  const text = [...(read ?? []), ...documents.map(({ testo }) => testo)].join('\n\n').trim()
  // Nobody can read the photo here (Windows): the message alone decides, and the card is filled by hand.
  if (!savesWarranty(request.text, read ? text : 'scontrino') || live.controller.signal.aborted) return
  const receipt = readReceipt(text, new Date())
  draft.warranty = {
    what: thingBought(request.text),
    ...receipt,
    months: LEGAL_MONTHS,
    text: text.slice(0, WARRANTY_TEXT_MAX),
    state: 'proposed'
  }
  userTurn.content += NOTE + (receipt.day ? '' : NO_DAY)
}
