import { shownName, shownRequest, type Automation, type AutomationTexts } from '../../../../shared/automations'
import { newId } from '../../newId'

/** The automation as it is being written in the sheet. */
export type Draft = Pick<
  Automation,
  'id' | 'nome' | 'richiesta' | 'ora' | 'giorni' | 'monthDay' | 'quadernoId' | 'webSearch' | 'mode' | 'attiva'
> & { beforeEvent?: number; folder: string; procedureId: string; model: string; notes: string; onlyIfChanged: boolean }

/**
 * A blank draft: every day at 12:30, with web search.
 *
 * @returns the draft, with a new id
 */
export const newDraft = (): Draft => ({
  id: newId(),
  nome: '',
  richiesta: '',
  ora: '12:30',
  giorni: [0, 1, 2, 3, 4, 5, 6],
  quadernoId: '',
  webSearch: true,
  mode: 'chat',
  attiva: true,
  folder: '',
  procedureId: '',
  model: '',
  notes: '',
  onlyIfChanged: false
})

/**
 * Takes from a saved automation only what is written in the sheet.
 *
 * The computer keeps dal and esito on its own side.
 *
 * @param automation - the one being opened
 * @param texts - words of the screen
 * @returns the draft
 */
export const draftOf = (automation: Automation, texts: AutomationTexts): Draft => {
  const { id, ora, giorni, monthDay, quadernoId, webSearch, mode, attiva } = automation
  return {
    id,
    // The digest nobody has rewritten is shown, and saved, in the language of the screen.
    nome: shownName(automation, texts),
    richiesta: shownRequest(automation, texts),
    ora,
    giorni,
    ...(monthDay !== undefined ? { monthDay } : {}),
    quadernoId,
    webSearch,
    mode,
    attiva,
    folder: automation.folder ?? '',
    procedureId: automation.procedureId ?? '',
    model: automation.model ?? '',
    notes: automation.notes ?? '',
    onlyIfChanged: automation.onlyIfChanged === true,
    ...(automation.beforeEvent ? { beforeEvent: automation.beforeEvent } : {})
  }
}

/**
 * Whether the draft differs from the saved automation, compared as the sheet shows it.
 * A missing automation counts as a change. The translated digest is not a change.
 *
 * @param draft - what is written
 * @param saved - the automation with the same id, if it exists
 * @param texts - words of the screen
 * @returns true when saving would change something
 */
export function draftChanged(draft: Draft, saved: Automation | undefined, texts: AutomationTexts): boolean {
  const shown = saved && draftOf(saved, texts)
  if (!shown) return true
  // Both sides' fields: a day of the month taken away is a change too.
  const fields = new Set([...Object.keys(draft), ...Object.keys(shown)]) as Set<keyof Draft>
  return [...fields].some((field) => String(draft[field]) !== String(shown[field]))
}
