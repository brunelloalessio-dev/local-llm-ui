// The instructions a repository keeps for coding agents (`AGENTS.md` and the like), offered as its notes.
// ! What the file says stays data until the person reads it and says yes: a repository cloned from
// elsewhere could use it to steer the model.
import { readFileSync, statSync } from 'fs'
import type { RepoInstructions } from '../../shared/coding'
import { REPO_INSTRUCTIONS_FILE_MAX, REPO_NOTES_MAX } from '../../shared/limits'
import { insideRepo } from './confine'

/** The files looked for, in this order: the first one found wins. */
export const INSTRUCTION_FILES = ['AGENTS.md', 'CLAUDE.md', '.github/copilot-instructions.md']

/**
 * Cuts a text to the notes' limit, at the last paragraph (or line) break when there is one in the
 * second half, so the notes do not end mid-sentence.
 *
 * @param text - the whole file
 * @param max - the limit, in characters
 * @returns the text that fits and whether something was left out
 * @example fitNotes('a\n\nb', 2) // { text: 'a', cut: true }
 */
export function fitNotes(text: string, max = REPO_NOTES_MAX): { text: string; cut: boolean } {
  const whole = text.replace(/\r\n?/g, '\n').trim()
  if (whole.length <= max) return { text: whole, cut: false }
  const head = whole.slice(0, max)
  const paragraph = head.lastIndexOf('\n\n')
  const line = head.lastIndexOf('\n')
  const at = paragraph > max / 2 ? paragraph : line > max / 2 ? line : max
  return { text: head.slice(0, at).trimEnd(), cut: true }
}

/**
 * Reads the instructions of a repository, if it has some.
 * ! Each path is confined like any other read: a link that leads out of the repository is not followed.
 *
 * @param repoPath - the repository's folder
 * @returns the first instructions file found, cut to the notes' limit; null if there is none, it is
 *   empty, too big or unreadable
 */
export function readRepoInstructions(repoPath: string): RepoInstructions | null {
  for (const file of INSTRUCTION_FILES) {
    try {
      const place = insideRepo(repoPath, file, false)
      if (!place) continue
      const info = statSync(place.full)
      if (!info.isFile() || info.size > REPO_INSTRUCTIONS_FILE_MAX) continue
      const fitted = fitNotes(readFileSync(place.full, 'utf8'))
      if (fitted.text) return { file, ...fitted }
    } catch {
      /* not there: the next one */
    }
  }
  return null
}
