// «Rileggi»: the model of a coding chat looks again at what the chat changed. ! It only reads: no step is made, nothing
// is written in the repository or in the chat, and only a model on this computer sees the code.
import type { CodingAction } from '../../shared/coding'
import {
  doubtsQuestion,
  doubtsRead,
  DOUBTS_SCHEMA,
  DOUBTS_SYSTEM,
  type DiffDoubt,
  type DiffReview
} from '../../shared/diffReview'
import { DOUBT_DIFF_MAX, DOUBT_FILE_MAX, DOUBT_TIMEOUT_MS } from '../../shared/limits'
import { replyInProgress } from '../chat'
import { externalDestination } from '../computerFiles'
import { computerLanguage, computerTexts } from '../language'
import { askOnce } from '../ollama'
import { getSettings } from '../store'
import { codingChanges } from './changes'
import { insideRepo } from './confine'
import { currentText } from './files'

/** One reading at a time, from whatever device. */
let reading = false

/** The whole file as it is now, when it is short enough to help. */
function wholeFile(repoPath: string, path: string): string {
  const place = insideRepo(repoPath, path, false)
  const text = place ? currentText(place.full) : null
  return text && text.length <= DOUBT_FILE_MAX ? text : ''
}

/**
 * Reads every changed file again.
 *
 * @param chat - the chat: its id, its model and its record
 * @param repoPath - the repository's folder
 * @returns the doubts, the files that were too long or not understood, or why nothing was read
 */
export async function reviewChanges(
  chat: { id: string; model: string; log: CodingAction[] },
  repoPath: string
): Promise<DiffReview> {
  const words = computerTexts().coding.review
  if (reading || replyInProgress()) return { doubts: [], error: words.busy }
  reading = true
  try {
    const settings = getSettings()
    // A chat may have no model of its own.
    const model = chat.model || settings.defaultModel
    if (await externalDestination(model)) return { doubts: [], error: words.online }
    const language = computerLanguage() === 'it' ? 'italiano' : 'inglese'
    const doubts: DiffDoubt[] = []
    const unread: string[] = []
    for (const change of codingChanges(chat.id, repoPath, chat.log)) {
      // The end of a long diff is folded away, and a doubt about it would have no line.
      if (!change.diff || change.diff.length > DOUBT_DIFF_MAX || /\n~\d+$/.test(change.diff)) {
        unread.push(change.path)
        continue
      }
      const raw = await askOnce(
        settings,
        model,
        DOUBTS_SYSTEM,
        doubtsQuestion(change, wholeFile(repoPath, change.path), language),
        AbortSignal.timeout(DOUBT_TIMEOUT_MS),
        DOUBTS_SCHEMA
      ).catch(() => '')
      // Nothing at all is a model that is off.
      if (!raw.trim()) return { doubts, error: words.model }
      const found = doubtsRead(raw, change)
      if (found) doubts.push(...found)
      else unread.push(change.path)
    }
    return { doubts, ...(unread.length && { unread }) }
  } finally {
    reading = false
  }
}
