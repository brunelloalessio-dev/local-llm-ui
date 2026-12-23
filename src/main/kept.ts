/**
 * The collection of sheets, tables and charts kept by hand, on disk with the chats (`dati.json`, so in the copies
 * and encrypted with them). It is asked for when it is opened: the state sent to every screen does not carry it.
 */
import { randomUUID } from 'crypto'
import { isDeepStrictEqual } from 'util'
import { fitsKept, gridFrom, keptContent, type KeepProblem, type KeptEntry, type KeptThing } from '../shared/kept'
import { KEPT_MAX, KEPT_NAME_MAX } from '../shared/limits'
import { placesFrom } from '../shared/sheetMarks'
import { oneLine } from '../shared/validate'
import { computerTexts } from './language'
import { persist } from './storage/disk'
import { data } from './storage/state'
import { getConversation } from './store'

/** Everything kept in the collection. */
const all = (): KeptThing[] => data.kept ?? []

/** Saves the collection. */
function setKept(kept: KeptThing[]): void {
  data.kept = kept
  persist()
}

/** A kept thing without what the collection adds to it: its name, its day and where it comes from. */
const contentOf = ({ id: _id, name: _name, at: _at, chatId: _chatId, ...content }: KeptThing) => content

/** @returns what is in the collection, last changed first, without the contents */
export const keptEntries = (): KeptEntry[] =>
  all()
    .map(({ id, kind, name, at, chatId }) => {
      const chat = chatId ? getConversation(chatId)?.title : undefined
      return { id, kind, name, at, ...(chat ? { chat } : {}) }
    })
    // The last kept first also when two share the same moment.
    .reverse()
    .sort((a, b) => b.at - a.at)

/** @param id - the thing, not trusted @returns it with its contents, or null */
export const keptThing = (id: unknown): KeptThing | null => all().find((thing) => thing.id === id) ?? null

/**
 * Keeps something new.
 *
 * @param value - `kind`, `name`, `grid` or `chart`, and `chatId`, not trusted
 * @returns the id it can be found by, or why it was not kept
 */
export function keepThing(value: Record<string, unknown>): { id: string } | { error: KeepProblem } {
  const content = keptContent(value)
  if ('error' in content) return content
  const found = getConversation(oneLine(value.chatId, 80))
  // ! A temporary chat leaves nothing behind: neither its title nor its id.
  const chat = found && !found.temporary ? found : null
  // The button forgets when the page is opened again: the same thing of the same chat is not kept twice.
  // ! Two empty texts of the same chat are two texts.
  const same =
    chat &&
    content.kind !== 'text' &&
    all().find((thing) => thing.chatId === chat.id && isDeepStrictEqual(contentOf(thing), content))
  if (same) return { id: same.id }
  if (all().length >= KEPT_MAX) return { error: 'full' }
  const name =
    // A text is named after its first line, not after the chat beside it.
    oneLine(value.name, KEPT_NAME_MAX) || (content.kind === 'text' ? '' : oneLine(chat?.title, KEPT_NAME_MAX))
  const id = randomUUID()
  const thing = {
    id,
    name: name || computerTexts().kept.nameless[content.kind],
    at: Date.now(),
    ...(chat ? { chatId: chat.id } : {}),
    ...content
  }
  setKept([...all(), thing])
  return { id }
}

/**
 * Writes the cells of a kept sheet again, as they are changed.
 *
 * @param id - the sheet, not trusted
 * @param cells - its cells, not trusted
 * @param places - those still to check, not trusted
 * @returns false when it is gone, or the cells are not good
 */
export function saveKeptSheet(id: unknown, cells: unknown, places?: unknown): boolean {
  const grid = gridFrom(cells)
  if (!grid || !fitsKept(grid) || keptThing(id)?.kind !== 'sheet') return false
  const doubts = placesFrom(places, grid)
  setKept(
    all().map((thing) => {
      if (thing.id !== id) return thing
      const { doubts: _before, ...rest } = thing
      return { ...rest, grid, ...(doubts.length > 0 && { doubts }), at: Date.now() }
    })
  )
  return true
}

/** Gives a kept thing another name; an empty one changes nothing. */
export function renameKept(id: unknown, value: unknown): void {
  const name = oneLine(value, KEPT_NAME_MAX)
  if (name)
    changeKept(id, (thing) => ({
      ...thing,
      name,
      // A text follows its first line only until somebody names it.
      ...(thing.writing && { writing: { ...thing.writing, named: true } })
    }))
}

/**
 * Changes one kept thing.
 *
 * @param id - the thing, not trusted; when it is gone nothing happens
 * @param change - gives the thing as it becomes
 */
export const changeKept = (id: unknown, change: (thing: KeptThing) => KeptThing): void =>
  setKept(all().map((thing) => (thing.id === id ? change(thing) : thing)))

/** Takes a thing out of the collection. */
export const takeAwayKept = (id: unknown): void => setKept(all().filter((thing) => thing.id !== id))
