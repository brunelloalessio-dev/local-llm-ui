import { lastRemoteModels } from '../../app/knownRemoteModels'
import { useSheetActions, useSheetData } from '../../app/sheetState'
import { DIARY_PROJECT } from '../../../../shared/diary'
import { externalService } from '../../../../shared/modelLocation'
import { projectModel } from '../../../../shared/notebooks'
import { useCloseSheet } from '../common/closeSheet'

/**
 * «Chiedi al diario»: a chat in the project of the diary, where the search of the documents answers.
 *
 * @returns what closes the sheet and opens that chat, ready to write; null when nobody could answer, because the project
 * is not there or its model is not on this computer and is not given the documents
 */
export function useAskDiary(): (() => Promise<void>) | null {
  const { state, settings } = useSheetData()
  const { mergeSnapshot, setPendingSearch, setHint } = useSheetActions()
  const close = useCloseSheet()
  const model = projectModel(settings, DIARY_PROJECT)
  if (!settings.quaderni.some(({ id }) => id === DIARY_PROJECT)) return null
  if (externalService(settings, model, lastRemoteModels())) return null
  return async () => {
    close()
    setPendingSearch('')
    setHint('')
    // As the sidebar does: a chat still empty is moved, no second one is made.
    const current = state.conversations.find(({ id }) => id === state.activeId)
    const empty = current && !current.messages.length && !current.temporary && !current.repoId
    const id = empty ? current.id : (await window.lume.createConversation(DIARY_PROJECT)).activeId
    if (!id) return
    // ! Web off: with it on, every look into the diary would first stop on a question.
    const change = { quadernoId: DIARY_PROJECT, model, mode: 'chat' as const, webSearch: false }
    mergeSnapshot(await window.lume.patchConversation(id, change), id)
    // After the sheet has given the focus back.
    window.setTimeout(() => document.getElementById('messaggio')?.focus(), 0)
  }
}
