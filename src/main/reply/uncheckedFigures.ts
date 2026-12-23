// The numbers and dates of an answer about a document that the document does not hold.
import { unfoundFigures } from '../../shared/answerCheck'
import { attachmentsOf } from '../../shared/attachments'
import { DOCUMENT_SEARCH_TOOL } from '../../shared/projectDocuments'
import type { Live } from './live'

/**
 * Sets or clears the line under an answer about a document. It speaks only when there is a document
 * to compare with: one attached to the chat, or pieces of the project documents read for it. A chat
 * with photos is left alone, since their figures are not text here.
 *
 * @param live - the reply, with the text already as it will be shown
 */
export function markUncheckedFigures(live: Live): void {
  const { conversation, draft } = live
  delete draft.unchecked
  const sent = conversation.messages.filter((message) => message.role === 'user')
  const attached = sent.flatMap((message) => attachmentsOf(message))
  const searched = draft.traces?.some((trace) => trace.name === DOCUMENT_SEARCH_TOOL)
  if (live.coding || (!attached.length && !searched) || sent.some((message) => message.images?.length || message.image))
    return
  const today = new Date()
  const sources = [
    // Today is known to the model without being written anywhere.
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
    ...attached.map((doc) => `${doc.nome}\n${doc.testo}`),
    ...sent.map((message) => message.content),
    ...conversation.transcript.filter((turn) => turn.role !== 'assistant').map((turn) => turn.content),
    // The sums Fioca has made on a sheet, drawn next to the words.
    ...(draft.sheetCharts ?? []).flatMap((chart) => chart.points.map((point) => `${point.name} ${point.value}`)),
    // The instructions of the project and the memory hold figures too.
    live.system
  ]
  const missing = unfoundFigures(draft.content, sources)
  if (missing.length) draft.unchecked = missing
}
