/**
 * Changes to files the model proposes («rename this variable», «fix this line»). The model only
 * draws a card with the edits; nothing is written until the person presses «Apply», and then the
 * old text is kept so that «Undo» can put it back.
 */
import { PATCH_EDITS_MAX, PATCH_FILES_MAX, PATCH_TEXT_MAX } from './limits'

/** The name of the tool the model calls. */
export const PATCH_TOOL = 'proponi_modifiche'

/** What the person can answer on the card. */
export type PatchChoice = 'applica' | 'annulla' | 'no'

/** One replacement: the text to find (it must occur once in the file) and what takes its place. */
export type PatchEdit = { find: string; replace: string }

/** What the model asked, before the files are looked at. */
export type PatchRequest = { file: string; edits: PatchEdit[] }

/** The edits for one file, with the file the computer resolved them to. */
export type PatchFile = {
  /** The name shown on the card. */
  name: string
  /** The full path. ! Never taken from the model: the computer finds it among the files allowed. */
  path: string
  edits: PatchEdit[]
  /** Fingerprint of the text after the edits were written, so «Undo» does not undo someone else's change. */
  appliedHash?: string
}

/** The card as it is saved on the answer that proposed the changes. */
export type PatchOnMessage = {
  files: PatchFile[]
  state: 'proposed' | 'applied' | 'undone' | 'dropped'
  /** The folder of the old texts kept for «Undo». */
  backup?: string
  /** True once the model has been told what happened (with the next message). */
  told?: boolean
}

/**
 * Reads what the model asked for, which is not trusted: edits grouped by file, with limits.
 *
 * @param args - the arguments of the call
 * @returns the requests, or why it was refused
 * @example patchFromArgs({ modifiche: [{ file: 'a.ts', trova: 'let x', sostituisci: 'const x' }] })
 */
export function patchFromArgs(args: Record<string, unknown>): { requests: PatchRequest[] } | { errore: string } {
  const list = Array.isArray(args.modifiche) ? args.modifiche : []
  if (!list.length) return { errore: 'modifiche è vuoto' }
  const byFile = new Map<string, PatchEdit[]>()
  for (const item of list) {
    const entry = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>
    const file = typeof entry.file === 'string' ? entry.file.trim() : ''
    const find = typeof entry.trova === 'string' ? entry.trova : ''
    const replace = typeof entry.sostituisci === 'string' ? entry.sostituisci : ''
    if (!file) return { errore: 'ogni modifica ha bisogno di file' }
    if (!find) return { errore: 'ogni modifica ha bisogno di trova, il testo da cambiare, preso dal file' }
    if (find.length > PATCH_TEXT_MAX || replace.length > PATCH_TEXT_MAX)
      return { errore: `trova e sostituisci sono al massimo ${PATCH_TEXT_MAX} caratteri: dividi in più modifiche` }
    if (find === replace) return { errore: 'trova e sostituisci sono uguali' }
    byFile.set(file, [...(byFile.get(file) ?? []), { find, replace }])
  }
  if (byFile.size > PATCH_FILES_MAX) return { errore: `al massimo ${PATCH_FILES_MAX} file per volta` }
  for (const edits of byFile.values())
    if (edits.length > PATCH_EDITS_MAX) return { errore: `al massimo ${PATCH_EDITS_MAX} modifiche per file` }
  return { requests: [...byFile].map(([file, edits]) => ({ file, edits })) }
}

/**
 * Lines added and removed by a list of edits, for the line under the file name.
 *
 * @param edits - the edits of one file
 * @returns how many lines come in and how many go out
 * @example patchCounts([{ find: 'a\nb', replace: 'c' }]) // { added: 1, removed: 2 }
 */
export function patchCounts(edits: PatchEdit[]): { added: number; removed: number } {
  /** How many lines a text has. */
  const lines = (text: string) => (text ? text.split('\n').length : 0)
  return {
    added: edits.reduce((sum, edit) => sum + lines(edit.replace), 0),
    removed: edits.reduce((sum, edit) => sum + lines(edit.find), 0)
  }
}

/**
 * The line that tells the model what happened to its proposal, to put after the next message.
 *
 * @param card - the card of the previous answer
 * @returns the text for the model, or empty if there is nothing to tell
 */
export function patchResultNote(card: PatchOnMessage | undefined): string {
  if (!card || card.told) return ''
  const names = card.files.map((file) => file.name).join(', ')
  if (card.state === 'applied') return `\n\n[L’utente ha applicato le modifiche che avevi proposto a: ${names}.]`
  if (card.state === 'dropped') return '\n\n[L’utente non ha applicato le modifiche che avevi proposto.]'
  return ''
}
