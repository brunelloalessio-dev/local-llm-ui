/**
 * The texts written with Fioca (`shared/writing.ts`), kept in the collection: how they are saved while someone types,
 * what the model reads of the open one, and the changes it proposes. ! Nothing the model writes becomes the text here:
 * a proposal waits beside it, and only the clicks in the editor bring it in.
 */
import { randomUUID } from 'crypto'
import { KEPT_NAME_MAX, REVISION_CHARS_MAX, WRITING_CHARS_MAX } from '../shared/limits'
import { isText, oneLine } from '../shared/validate'
import type { Conversation } from '../shared/types'
import { fromModel, nameFrom, type WritingOnMessage } from '../shared/writing'
import { changesIn, markChanges } from '../shared/writingDiff'
import type { SavedWriting } from '../shared/keptApi'
import { changeKept, keptThing } from './kept'
import { computerTexts } from './language'

/** What the model last read of a text, by chat: its answer is about that one, whatever was typed meanwhile. */
const lastRead = new Map<string, { id: string; text: string }>()

/** @param id - a kept thing, not trusted @returns it when it is a text */
function writingOf(id: unknown) {
  const thing = keptThing(id)
  return thing?.writing ? { id: thing.id, name: thing.name, ...thing.writing } : null
}

/**
 * Saves a text while it is written, with the changes still to decide.
 *
 * @param body - `id`, `text`, `rev` (the version the screen started from), `by` (that open editor), `known` (the proposal
 * the screen has seen) and `revised` (the text with what is still to decide), none trusted
 * @returns the new version; `elsewhere` when another screen wrote meanwhile and nothing was saved
 */
export function saveWriting(body: Record<string, unknown>): SavedWriting {
  const before = writingOf(body.id)
  const { text, revised } = body
  if (!before || !isText(text)) return { ok: false, errore: computerTexts().kept.gone }
  if (text.length > WRITING_CHARS_MAX || (isText(revised) && revised.length > WRITING_CHARS_MAX))
    return { ok: false, errore: computerTexts().kept.problems.big }
  const by = oneLine(body.by, 80)
  // ! Two screens on the same text: the second would wipe out the words of the first.
  if (body.rev !== before.rev && by !== before.by && text !== before.text) return { ok: false, elsewhere: true }
  // A proposal that came while this was on its way has not been seen: it stays.
  const unseen = before.proposal && before.proposal.id !== body.known ? before.proposal : undefined
  const left =
    isText(revised) && revised !== text
      ? { id: oneLine(body.known, 80) || randomUUID(), base: text, revised }
      : undefined
  const proposal = unseen ?? left
  const rev = before.rev + (text === before.text ? 0 : 1)
  changeKept(before.id, (thing) => ({
    ...thing,
    at: text === before.text ? thing.at : Date.now(),
    name: before.named ? thing.name : nameFrom(text, KEPT_NAME_MAX) || computerTexts().kept.nameless.text,
    writing: { text, rev, by, ...(proposal && { proposal }), ...(before.named && { named: true }) }
  }))
  return { ok: true, rev, name: keptThing(before.id)?.name }
}

const OPEN = 'Testo com’è adesso:\n'

/**
 * What the model is told of the text open beside the chat. ! It goes at the end of the message, never in the system
 * prompt, and the whole text only when it changed: sent every time it would fill the context.
 *
 * @param conversation - the chat, before this message is added
 * @param id - the open text, not trusted
 * @returns the note and what to write on the message, or null when there is no such text
 */
export function writingNote(conversation: Conversation, id: unknown): { note: string; mark: WritingOnMessage } | null {
  const writing = writingOf(id)
  if (!writing) return null
  const mark = { id: writing.id, name: writing.name }
  const head = '\n\n[Nota di Fioca, non dell’utente] Accanto alla chat è aperto un testo che l’utente sta scrivendo'
  if (writing.text.length > REVISION_CHARS_MAX)
    return { note: `${head}, ma è troppo lungo per leggerlo qui: se ti chiede di cambiarlo, diglielo.`, mark }
  lastRead.set(conversation.id, { id: writing.id, text: writing.text })
  const whole = `${OPEN}<testo>\n${writing.text}\n</testo>`
  const last = [...conversation.transcript]
    .reverse()
    .find((turn) => turn.role === 'user' && turn.content.includes(OPEN))
  const same = last?.content.includes(whole)
  return {
    note:
      `${head}. Tutto quello che ti chiede di scrivere, continuare, cambiare o correggere va lì, anche una lettera o una ` +
      'mail: niente blocchi di codice nella chat. Chiama proponi_revisione con il testo intero: # e ## per i titoli, - e 1. per gli elenchi, ** e * per grassetto e corsivo. Lascia identico quello che ' +
      'non ti chiede di cambiare e non ripetere il testo nella chat: le modifiche le accetta lui una per una. ' +
      `${same ? 'Il testo è rimasto quello che hai già letto.' : writing.text ? whole : 'Adesso è vuoto.'}`,
    mark
  }
}

/**
 * Puts beside a text the changes the model proposes, in place of those still to decide.
 *
 * @param conversation - the chat
 * @param id - the text
 * @param value - the whole new text, as the model wrote it, not trusted
 * @returns how many changes, or why there are none
 */
export function proposeWriting(conversation: Conversation, id: string, value: unknown): WritingOnMessage | string {
  const writing = writingOf(id)
  if (!writing) return 'il testo non c’è più'
  const read = lastRead.get(conversation.id)
  const base = read?.id === id ? read.text : writing.text
  const revised = isText(value) ? fromModel(value) : ''
  if (!revised) return 'testo è vuoto: scrivi il testo per intero'
  if (revised.length > REVISION_CHARS_MAX || base.length > REVISION_CHARS_MAX)
    return 'il testo è troppo lungo per rivederlo tutto insieme'
  const changes = changesIn(markChanges(base, revised))
  if (!changes) return 'il testo è uguale a quello che c’è: non c’è niente da cambiare'
  changeKept(id, (thing) => ({
    ...thing,
    writing: { ...thing.writing!, proposal: { id: randomUUID(), base, revised } }
  }))
  return { id, name: writing.name, changes }
}
