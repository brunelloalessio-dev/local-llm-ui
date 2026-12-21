import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { OllamaStatus, PersistedState } from '../../../shared/types'
import { NEWS_EDITION, NEWS_KEY, showsNews } from '../../../shared/whatsNew'
import type { AutomationProposal } from '../../../shared/automationProposal'
import type { Sheet } from './sheet'
import { rememberNewsSeen } from './newsSeen'
import { useLatest } from './useLatest'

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
  /** An automation proposed in the chat, opened in the automations to be changed there. */
  const [automationSeed, setAutomationSeed] = useState<AutomationProposal | null>(null)
  /** Settings should open on the notes, and the tidy should start by itself. */
  const [tidyOnOpen, setTidyOnOpen] = useState(false)
  const tidyOnOpenRef = useRef(false)
  const tidyStarted = useRef(false)
  // True while anything is open over the chat: then Esc and swipes are not for the chat.
  const settingsRef = useLatest(settingsOpen || sheet !== null || projectId !== null)
  // The first-run check happens only once.
  const firstRunChecked = useRef(false)

  // Closing Settings forgets the tidy request, so the next opening starts on the first tab.
  // While Settings are closed the ref may already be set for the opening that is about to happen.
  useEffect(() => {
    if (settingsOpen || !tidyOnOpenRef.current) return
    tidyOnOpenRef.current = false
    setTidyOnOpen(false)
  }, [settingsOpen])

  /** The next opening of Settings starts the tidy. One request, even if the sheet is drawn twice. */
  const prepareTidy = useCallback(() => {
    tidyStarted.current = false
    tidyOnOpenRef.current = true
    setTidyOnOpen(true)
  }, [])

  /**
   * True the first time the notes tab is shown for this opening.
   *
   * @returns whether this opening should ask the model
   */
  const claimTidy = useCallback(() => {
    if (!tidyOnOpenRef.current || tidyStarted.current) return false
    tidyStarted.current = true
    return true
  }, [])

  // The first time starts from the two questions, then the checklist. The computer says whether it is
  // a first time: the checklist alone also opens as long as nothing has been written.
  // After an update the news opens instead, in the window and on the phone.
  useEffect(() => {
    if (!state || firstRunChecked.current) return
    firstRunChecked.current = true
    const setup = window.lume.preparazione
    const used = state.conversations.some((chat) => chat.messages.length > 0)
    const needsCheck = !used && !localStorage.getItem('lume-preparata')
    void Promise.resolve(setup?.primaVolta())
      .catch(() => false)
      .then((firstTime) => {
        const seenNews = localStorage.getItem(NEWS_KEY)
        rememberNewsSeen(seenNews)
        // The window on a paired server has its own Fioca next to it, which already told the news.
        const news = !state.device && showsNews(seenNews, used)
        // Recorded on opening: it shows once, however it is closed. A fresh install records it too.
        localStorage.setItem(NEWS_KEY, NEWS_EDITION)
        if (firstTime) setSheet('scelte')
        else if (setup && needsCheck) setSheet('preparazione')
        else if (news) setSheet('novita')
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
    automationSeed,
    setAutomationSeed,
    tidyOnOpen,
    prepareTidy,
    claimTidy,
    settingsRef,
    finishChoices,
    closeSetup
  }
}
