import { AutomationForm } from './AutomationForm'
import { AutomationList } from './AutomationList'
import { AutomationSheetContext } from './automationSheet'
import { useAutomationSheet } from './useAutomationSheet'

/**
 * The sheet of the requests that start on their own: one candle each, lit or unlit.
 * It shows the list or, once one is opened, its form. With no props: it reads `useAutomations`.
 *
 * @returns the sheet
 */
export function AutomationsSheet() {
  const sheet = useAutomationSheet()
  return (
    <AutomationSheetContext.Provider value={sheet}>
      {sheet.draft ? <AutomationForm /> : <AutomationList />}
    </AutomationSheetContext.Provider>
  )
}
