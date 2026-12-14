import type { NoteCleanupResult } from '../shared/types'
import { externalService } from '../shared/modelLocation'
import { baseNotebook } from '../shared/notebooks'
import { NOTE_TIDY_MIN_LINES } from '../shared/limits'
import { noteLines, parseNoteChanges, NOTE_CHANGES_MAX, NOTE_CHANGES_SCHEMA } from '../shared/noteCleanup'
import { computerTexts } from './language'
import { askOnce } from './ollama'
import { getSettings, updateSettings } from './store'

/** Asks for the changes as a JSON list that the program can check line by line. */
const CLEANUP_PROMPT = `Ti do le righe di una nota con cose da ricordare su una persona, numerate.
Proponi di riordinarla: unire righe che dicono la stessa cosa, o togliere righe superate o contraddette da altre.
Non inventare niente e non cambiare il significato. Se non c'è niente da fare, rispondi [].
Rispondi solo con una lista JSON, al massimo ${NOTE_CHANGES_MAX} voci, ognuna fatta così:
{"togli": [numeri delle righe che spariscono], "scrivi": "la riga che le sostituisce, nella stessa lingua"}
Per togliere e basta, lascia "scrivi" vuoto. Ogni numero compare in una sola voce.`

/**
 * Asks the model which lines of the base note to merge or drop. Nothing is saved: each change
 * is shown and the user accepts or refuses it. The note never goes to an online model.
 *
 * @returns the checked changes, or the reason there are none
 */
export async function proposeNoteCleanup(): Promise<NoteCleanupResult> {
  const settings = getSettings()
  const lines = noteLines(baseNotebook(settings.quaderni)?.nota ?? '')
  if (lines.length < NOTE_TIDY_MIN_LINES) return { ok: false, errore: computerTexts().errors.noteTooShort }
  const online = externalService(settings, settings.defaultModel)
  if (online) return { ok: false, errore: computerTexts().errors.noteOnline(online) }
  // A failed answer still counts: the offer was made, so the notice stays quiet for a month.
  updateSettings({ noteTidyAt: Date.now() })
  try {
    const raw = await askOnce(
      settings,
      settings.defaultModel,
      CLEANUP_PROMPT,
      lines.map((line, index) => `${index + 1}. ${line}`).join('\n'),
      AbortSignal.timeout(180_000),
      NOTE_CHANGES_SCHEMA
    )
    // askOnce gives an empty text when the server answers with an error: that is not "nothing to tidy".
    if (!raw.trim()) return { ok: false, errore: computerTexts().errors.noteFailed }
    return { ok: true, changes: parseNoteChanges(raw, lines) }
  } catch {
    return { ok: false, errore: computerTexts().errors.noteFailed }
  }
}
