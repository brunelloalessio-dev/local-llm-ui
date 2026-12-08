import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { OllamaStatus, PersistedState } from '../../../shared/types'
import type { Sheet } from './sheet'

/**
 * What is open over the chat (settings, a sheet or a project) and the steps of the first start.
 *
 * @param state Chats and settings, null while loading.
 * @param setStatus Sets the status of the model.
 * @returns what is open with its setters, `settingsRef` which is true while anything is,
 *   `finishChoices` after the first-run questions and `closeSetup` for the checklist.
 */
export function useOverlays(state: PersistedState | null, setStatus: Dispatch<SetStateAction<OllamaStatus | null>>) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [sheet, setSheet] = useState<Sheet>(null)
  /** The project whose instructions are being looked at; empty string for a new one. */
  const [projectId, setProjectId] = useState<string | null>(null)
  const settingsRef = useRef(settingsOpen)
  // True while anything is open over the chat: then Esc and swipes are not for the chat.
  settingsRef.current = settingsOpen || sheet !== null || projectId !== null
  // The first-run check happens only once.
  const firstRunChecked = useRef(false)

  // The first time starts from the two questions, then the checklist. The computer says whether it is
  // a first time: the checklist alone also opens as long as nothing has been written.
  useEffect(() => {
    if (!state || firstRunChecked.current) return
    firstRunChecked.current = true
    const setup = window.lume.preparazione
    if (!setup) return
    const needsCheck =
      !localStorage.getItem('lume-preparata') && state.conversations.every((chat) => chat.messages.length === 0)
    void setup
      .primaVolta()
      .catch(() => false)
      .then((firstTime) => {
        if (firstTime) setSheet('scelte')
        else if (needsCheck) setSheet('preparazione')
      })
  }, [state])

  /** Records that the first-run questions were answered and goes on to the checklist. */
  function finishChoices() {
    void window.lume.preparazione?.sceltaFatta()
    setSheet('preparazione')
  }

  /** Closes the checklist for good and reads the model status again. */
  function closeSetup() {
    localStorage.setItem('lume-preparata', '1')
    setSheet(null)
    void window.lume.ollamaStatus().then(setStatus)
  }

  return {
    sheet,
    setSheet,
    settingsOpen,
    setSettingsOpen,
    projectId,
    setProjectId,
    settingsRef,
    finishChoices,
    closeSetup
  }
}
