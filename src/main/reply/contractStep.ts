// «Controlla questo contratto»: the model reads the document, in parts when it is long, and fills five lists with the
// words of the contract; the program looks for those words, and the answer is their card. No tool is added.
import { photosOf, attachmentsOf } from '../../shared/attachments'
import {
  asksContract,
  contractCheck,
  contractForModel,
  contractRows,
  CONTRACT_SCHEMA,
  CONTRACT_SYSTEM,
  type ContractRow
} from '../../shared/contract'
import { documentActionOf } from '../../shared/documentAction'
import { partSize, splitIntoParts } from '../../shared/documentParts'
import { CONTRACT_TIMEOUT_MS, PROJECT_DOCUMENT_CHARS } from '../../shared/limits'
import { fold } from '../../shared/memorySearch'
import { DOCUMENT_SEARCH_TOOL } from '../../shared/projectDocuments'
import { quoteFinder } from '../../shared/quoteCheck'
import type { Settings } from '../../shared/types'
import { computerTexts } from '../language'
import { askOnce, type StreamResult } from '../ollama'
import { projectDocuments } from '../projectDocuments'
import { cardsOfBefore } from '../storage/cardsTakenBack'
import { offersDocuments } from './documentSearchCall'
import type { Live } from './live'

/** A document to check. `project` is set for one of the project. */
type Contract = { name: string; text: string; cut: boolean; project?: string }

/**
 * Which contract is meant: the one attached now, or the last one of the chat, or one of the project, when it is named
 * or is the only one there.
 *
 * ! Those of the project only where their search is offered, and never with Web on: there each reading wants its yes.
 *
 * @param live - the reply
 * @param settings - the settings of the reply
 * @returns it, or null when it is not clear
 */
function contractMeant(live: Live, settings: Settings): Contract | null {
  const { conversation, documents, request } = live
  const before = [...conversation.messages].reverse().find((message) => attachmentsOf(message).length)
  const attached = documents.length ? documents : attachmentsOf(before)
  if (attached.length === 1) {
    const [{ nome, testo, tagliato }] = attached
    return { name: nome, text: testo, cut: tagliato === true }
  }
  if (attached.length || live.web || !conversation.quadernoId || !offersDocuments(live, settings)) return null
  const asked = fold(request.text)
  const contracts = projectDocuments(conversation.quadernoId).filter(
    ({ name, text }) => documentActionOf(name, text) === 'dates'
  )
  const named = contracts.filter(({ name }) =>
    (fold(name.replace(/\.[a-z\d]+$/i, '')).match(/\p{L}{4,}/gu) ?? []).some(
      (word) => asked.includes(word) && !/^(contratto|polizza|abbonamento|contract|policy)$/.test(word)
    )
  )
  const [found, ...others] = named.length ? named : contracts
  if (!found || others.length) return null
  const { name, text } = found
  return { name, text, cut: text.length >= PROJECT_DOCUMENT_CHARS, project: conversation.quadernoId }
}

/**
 * Reads a contract part by part.
 *
 * @param live - the reply
 * @param settings - its settings
 * @param contract - the document
 * @returns the rows found, or null when a part could not be read: «it is not there» would not be true
 */
async function readRows(live: Live, settings: Settings, contract: Contract): Promise<ContractRow[] | null> {
  const { controller, emit, conversation, request } = live
  const find = quoteFinder(contract.text)
  const parts = splitIntoParts(contract.text, partSize(live.budget))
  const words = computerTexts().activity
  const rows: ContractRow[] = []
  for (const [index, part] of parts.entries()) {
    const text = parts.length > 1 ? words.documentPart(index + 1, parts.length) : words.readingContract
    emit({ type: 'activity', conversationId: conversation.id, text })
    const raw = await askOnce(
      settings,
      request.model,
      CONTRACT_SYSTEM,
      part,
      AbortSignal.any([controller.signal, AbortSignal.timeout(CONTRACT_TIMEOUT_MS)]),
      CONTRACT_SCHEMA
    ).catch(() => '')
    const found = controller.signal.aborted ? null : contractRows(raw, find)
    if (!found) return null
    rows.push(...found)
  }
  return rows
}

/**
 * Checks a contract, when the message asks for it.
 *
 * @param live - the reply
 * @returns the answer, already on the draft; null when the model has to answer as usual
 */
export async function answerContract(live: Live): Promise<StreamResult | null> {
  const { request, conversation, draft, settings, controller } = live
  if (!settings || request.mode !== 'chat' || request.unattended || conversation.automatic || request.telegram)
    return null
  if (!asksContract(request.text)) return null
  if (request.rewrite) {
    const { contract } = cardsOfBefore(conversation.id, request.text, photosOf(request)[0])
    if (contract) draft.contract = contract
    return null
  }
  const contract = contractMeant(live, settings)
  if (!contract?.text.trim()) return null
  const rows = await readRows(live, settings, contract)
  if (!rows || controller.signal.aborted) return null
  draft.contract = contractCheck(contract, rows, new Date())
  draft.content = computerTexts().contract.answer(rows.length > 0)
  // A long document never went in whole: what was found in it is in the answer.
  if (live.inParts) live.userTurn.content = `${live.shortRequest}\n\nDocumento «${contract.name}»: letto a parti.`
  // ! The words of a document of the project never go to a model that is not on this computer.
  const reads = contract.project ? DOCUMENT_SEARCH_TOOL : undefined
  return { content: contractForModel(draft.contract), thinking: '', toolCalls: [], reads }
}
