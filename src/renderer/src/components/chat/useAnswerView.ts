import { useEffect, useState } from 'react'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { isReading, onReadingChange } from '../../readAloud'
import { useChatCommands, useOpenChat } from './conversation'
import { useRevisionPanel } from './revisionOpen'
import { messageView, versionIndex } from './messages'
import { useFind } from './useFindInChat'
import { useOnChange } from '../common/useOnChange'

/**
 * The state of one answer: which version is on screen, and the buttons that change for a moment.
 *
 * @param message - the answer
 * @param canRetry - whether it can be redone; it also unlocks versions, follow-ups, notes and reading
 * @returns what the pieces of the answer read
 */
export function useAnswerView(message: UiMessage, canRetry: boolean) {
  const { streamingMessageId, conversation } = useOpenChat()
  const [branchNote, setBranchNote] = useState(false)
  const [reminding, setReminding] = useState(false)
  const commands = useChatCommands()
  const { setOpenId } = useRevisionPanel()
  const { query } = useFind()
  const { lingua: language, testi } = useLanguage()
  // Older versions of a redone answer; the index equal to their number is the current one.
  const previous = message.versioni?.length || 0
  const [view, setView] = useState(previous)
  const [copied, setCopied] = useState(false)
  const [shared, setShared] = useState('')
  const [reading, setReading] = useState(() => isReading(message.id))
  useEffect(() => onReadingChange(() => setReading(isReading(message.id))), [message.id])
  // A new answer or a new version brings the view back to the latest.
  useOnChange(JSON.stringify([message.id, previous]), () => setView(previous))
  // While searching, shows the version that contains the searched text.
  useOnChange(JSON.stringify([message.id, message.content, previous, query]), () => {
    if (!query) return
    const found = versionIndex(message, query)
    if (found != null) setView(found)
  })
  // "Copied" goes back to the normal label after a moment.
  useEffect(() => {
    if (!copied && !shared) return
    const timer = window.setTimeout(() => {
      setCopied(false)
      setShared('')
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [copied, shared])
  return {
    message,
    canRetry,
    shown: messageView(message, view),
    streaming: message.id === streamingMessageId,
    latest: view >= previous,
    view,
    setView,
    previous,
    copied,
    setCopied,
    shared,
    setShared,
    reading,
    branchNote,
    setBranchNote,
    reminding,
    setReminding,
    language,
    labels: testi.chat,
    reliability: testi.reliability,
    /** Opens the panel beside the chat: a revision, or «What I decided so far». */
    openPanel: setOpenId,
    conversation,
    commands
  }
}
