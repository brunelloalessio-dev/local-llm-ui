import type { Notebook } from './types'

// Longest note, instructions, sources and name of a project, in characters.
const NOTE_MAX = 20000
const INSTRUCTIONS_MAX = 8000
const SOURCES_MAX = 2000
const NAME_MAX = 40
/** How many projects can be created. */
export const MAX_PROJECTS = 19
/** The base project plus the others. */
const MAX = MAX_PROJECTS + 1

/** A trimmed string cut to `max`; '' for anything that is not text. */
function field(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/**
 * Cleans the list of projects coming from disk, a backup or the network.
 *
 * @param input The list, the active id and the old single note.
 * @returns At least one project, a valid active id and that project's note.
 */
export function normalizeNotebooks(input: { quaderni?: unknown; quadernoId?: unknown; nota?: unknown }): {
  quaderni: Notebook[]
  quadernoId: string
  nota: string
} {
  const initialNote = typeof input.nota === 'string' ? input.nota.trim().slice(0, NOTE_MAX) : ''
  const rawList = Array.isArray(input.quaderni) ? input.quaderni : []
  const seen = new Set<string>()
  const notebooks: Notebook[] = []
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue
    const row = item as { id?: unknown; nome?: unknown; nota?: unknown; consegna?: unknown; fonti?: unknown }
    const id = String(row.id || '')
      .trim()
      .slice(0, 80)
    if (!id || seen.has(id)) continue
    seen.add(id)
    const name =
      String(row.nome || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, NAME_MAX) || 'Progetto'
    const note = String(row.nota || '')
      .trim()
      .slice(0, NOTE_MAX)
    const instructions = field(row.consegna, INSTRUCTIONS_MAX)
    const sources = field(row.fonti, SOURCES_MAX)
    notebooks.push({
      id,
      nome: name,
      nota: note,
      consegna: instructions || undefined,
      fonti: sources || undefined
    })
    if (notebooks.length === MAX) break
  }
  // With no project at all, the base one is created and takes over the note saved before projects existed.
  if (notebooks.length === 0) notebooks.push({ id: 'personale', nome: 'Personale', nota: initialNote })
  const requested = String(input.quadernoId || '')
  const quadernoId = notebooks.some((notebook) => notebook.id === requested) ? requested : notebooks[0].id
  const note = notebooks.find((notebook) => notebook.id === quadernoId)?.nota || ''
  return { quaderni: notebooks, quadernoId, nota: note }
}

/** The project of chats outside projects. All the others are projects, shown as folders. */
export function baseNotebook(notebooks: Notebook[]): Notebook {
  return notebooks.find((notebook) => notebook.id === 'personale') ?? notebooks[0]
}

/** The projects shown as folders: all but the base one. */
export function projectsOf(notebooks: Notebook[]): Notebook[] {
  const base = baseNotebook(notebooks)
  return notebooks.filter((notebook) => notebook !== base)
}

/**
 * The note to use for a chat.
 *
 * @param settings Projects, active id and the active note.
 * @param id The chat's project; the active one if missing.
 */
export function notebookNote(
  settings: { quaderni: Notebook[]; quadernoId: string; nota: string },
  id?: string
): string {
  const chosen = id || settings.quadernoId
  return settings.quaderni.find((notebook) => notebook.id === chosen)?.nota ?? settings.nota
}

/**
 * Finds a project.
 *
 * @param settings Projects and active id.
 * @param id The wanted project; the active one if missing.
 * @returns The project, or undefined if the id no longer exists.
 */
export function notebookOf(settings: { quaderni: Notebook[]; quadernoId: string }, id?: string): Notebook | undefined {
  const chosen = id || settings.quadernoId
  return settings.quaderni.find((notebook) => notebook.id === chosen)
}
