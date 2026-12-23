// When a message is about the bills, Fioca reads them by itself before the model speaks: the card is drawn from them, and
// the model gets the figures to explain. No tool is added, so nothing grows in what the model reads in every chat.
import { photosOf } from '../../shared/attachments'
import { asksForBills, readBill } from '../../shared/bills'
import { billsForModel, compareBills } from '../../shared/billsCompare'
import { DOCUMENT_SEARCH_TOOL } from '../../shared/projectDocuments'
import type { Settings, ToolTrace } from '../../shared/types'
import { computerTexts } from '../language'
import { cardsOfBefore } from '../storage/cardsTakenBack'
import { projectDocuments } from '../projectDocuments'
import { offersDocuments } from './documentSearchCall'
import type { Live } from './live'

/**
 * Compares the bills attached to the message and those of the project, and puts them on the answer.
 *
 * ! The documents of the project are read only where their search is offered, and never with Web on: there each reading
 * wants its own yes. The figures go to the model as a search in the documents, so they are taken away if the chat later
 * goes on with a model that is not on this computer.
 *
 * @param live - the reply
 * @param settings - the settings of the reply
 */
export function compareBillsFirst(live: Live, settings: Settings): void {
  const { request, conversation, draft, documents, emit } = live
  if (request.mode !== 'chat') return
  if (request.rewrite) {
    // The answer is only said in another way: the table stays, and its figures are in the answer to write again.
    const { bills } = cardsOfBefore(conversation.id, request.text, photosOf(request)[0])
    if (bills) draft.bills = bills
    return
  }
  const attached = documents.flatMap(({ nome, testo }) => readBill({ name: nome, text: testo }))
  if (attached.length < 2 && !asksForBills(request.text)) return
  const project = !live.web && offersDocuments(live, settings) ? conversation.quadernoId : undefined
  const kept = project
    ? projectDocuments(project).flatMap(({ name, text }) =>
        readBill({ name, text }).map((bill) => ({ ...bill, project }))
      )
    : []
  const found = compareBills([...attached, ...kept])
  if (!found) return
  draft.bills = found
  const facts = billsForModel(found)
  const count = found.groups.reduce((sum, { bills }) => sum + bills.length, 0)
  const trace: ToolTrace = {
    id: `${draft.id}-bills`,
    name: DOCUMENT_SEARCH_TOOL,
    label: computerTexts().bills.compared(count),
    detail: found.groups.flatMap(({ bills }) => bills.map((bill) => bill.document)).join('\n')
  }
  const at = draft.traces?.length ?? 0
  draft.traces = [...(draft.traces ?? []), trace]
  emit({ type: 'trace', conversationId: conversation.id, messageId: draft.id, trace, indice: at })
  // Attached bills are in the message already, and so are their figures: with an online model a reading of the documents
  // would be taken away.
  if (!project) {
    live.userTurn.content += `\n\n[Nota di Fioca, non dell’utente] ${facts}`
    return
  }
  conversation.transcript.push(
    {
      role: 'assistant',
      content: '',
      tool_calls: [{ function: { name: DOCUMENT_SEARCH_TOOL, arguments: { query: 'bollette' } } }]
    },
    { role: 'tool', tool_name: DOCUMENT_SEARCH_TOOL, content: facts }
  )
}
