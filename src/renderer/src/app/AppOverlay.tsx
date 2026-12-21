import { AppSheets } from './AppSheets'
import { PdfPasswordSheet } from '../components/viewer/PdfPasswordSheet'
import { useReadyFrame } from './appFrame'
import { bind, ContextStack } from './ContextStack'
import {
  ChangesContext,
  OverlaysContext,
  SheetActionsContext,
  SheetDataContext,
  type Changes,
  type SheetActions,
  type SheetData
} from './sheetState'

/**
 * The sheets that open over the chat: settings, setup, automations and the rest.
 *
 * @returns the sheets
 */
export function AppOverlay() {
  const frame = useReadyFrame()
  return (
    <ContextStack
      bindings={[
        bind(OverlaysContext, frame.overlays),
        bind(SheetDataContext, {
          state: frame.state,
          settings: frame.settings,
          busy: frame.streaming !== null,
          tries: frame.tries
        } satisfies SheetData),
        bind(SheetActionsContext, {
          setStatus: frame.setStatus,
          setPendingSearch: frame.setPendingSearch,
          setHint: frame.setHint,
          mutate: frame.mutate,
          mergeSnapshot: frame.mergeSnapshot,
          applySettings: frame.applySettings,
          startTry: frame.startTry
        } satisfies SheetActions),
        bind(ChangesContext, {
          deleted: frame.deleted,
          setDeleted: frame.setDeleted,
          undoDelete: frame.undoDelete,
          saveProject: frame.saveProject,
          deleteProject: frame.deleteProject
        } satisfies Changes)
      ]}
    >
      <AppSheets />
      <PdfPasswordSheet />
    </ContextStack>
  )
}
