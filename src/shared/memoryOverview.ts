/**
 * Everything Fioca remembers about the person, as «Settings › Memory» lists it: the lines of the
 * «things to remember» note of every project. Each line can be corrected or taken away, and all of it
 * can go at once. Logic only, with no Electron and no DOM.
 */
import { applyMemoryChange } from './memoryChange'
import { noteLines } from './noteCleanup'

/** The lines a project remembers. */
export type RememberedProject = { id: string; name: string; lines: string[] }

/** The part of a project this file reads and writes. */
type NoteHolder = { id: string; nome: string; nota: string }

/**
 * The projects that remember something, in their order, each with its lines.
 *
 * @param projects - the projects of the settings
 * @returns only the projects whose note has a line
 * @example rememberedByProject([{ id: 'p', nome: 'Personale', nota: 'Ha due gatti' }])[0].lines // ['Ha due gatti']
 */
export function rememberedByProject(projects: NoteHolder[]): RememberedProject[] {
  return projects
    .map((project) => ({ id: project.id, name: project.nome, lines: noteLines(project.nota) }))
    .filter((project) => project.lines.length > 0)
}

/**
 * The note with one line rewritten, or taken away when the new text is empty.
 *
 * @param note - the note as it is
 * @param line - the line to change, as the list shows it
 * @param next - the new text; empty to take the line away
 * @returns the new note
 * @example changeLine('Vive a Roma\nHa due gatti', 'Vive a Roma', 'Vive a Milano') // 'Vive a Milano\nHa due gatti'
 */
export function changeLine(note: string, line: string, next: string): string {
  const text = next.trim()
  return applyMemoryChange(note, {
    add: [],
    change: text ? [{ from: line, to: text }] : [],
    remove: text ? [] : [line]
  })
}

/**
 * Every project with its note emptied; instructions and the rest stay.
 *
 * @param projects - the projects of the settings
 * @returns the same projects with no note
 */
export const forgetAll = <T extends NoteHolder>(projects: T[]): T[] =>
  projects.map((project) => ({ ...project, nota: '' }))
