import type { SavedPrompt } from '../../../shared/prompts'
import { promptFields } from '../../../shared/promptFields'
import { askFields } from '../components/prompts/promptFieldsStore'
import type { PersistedState } from '../../../shared/types'
import type { PromptsState } from '../components/prompts/promptsState'
import type { Sheet } from './sheet'

/**
 * What the library of prompts can do in the app: put a text in the message box and open the sheet.
 *
 * @param prompts the saved prompts
 * @param app the setters it needs
 * @returns the value of the prompts context
 */
export function promptsHandlers(
  prompts: SavedPrompt[],
  app: {
    setDraft: (text: string) => void
    setProcedure: (procedure: { id: string; nome: string } | null) => void
    setSheet: (sheet: Sheet) => void
    setMenu: (open: boolean) => void
    mergeSnapshot: (state: PersistedState) => void
  }
): PromptsState {
  return {
    prompts,
    onUse: (prompt) => {
      // A saved request with blanks asks for its values first, in a small form over the chat.
      if (promptFields(prompt.testo).length) askFields(prompt)
      else if (prompt.procedure) app.setProcedure({ id: prompt.id, nome: prompt.nome })
      else app.setDraft(prompt.testo)
      app.setSheet(null)
      app.setMenu(false)
      // After the sheet is gone, so that the box can take the focus.
      window.setTimeout(() => document.getElementById('messaggio')?.focus(), 0)
    },
    onManage: () => {
      app.setMenu(false)
      app.setSheet('prompt')
    },
    onState: app.mergeSnapshot
  }
}
