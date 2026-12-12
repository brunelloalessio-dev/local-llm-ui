import { useEffect, useState } from 'react'
import type { EncryptionStatus } from '../../../../shared/encryption'
import { useLanguage } from '../../language'
import { isOnServer } from './settingsState'

/**
 * The state of the block «Encrypt the chats»: where encryption stands, what is open (the sheet, the field
 * of a phrase, the phrase shown again) and the last notice or error.
 *
 * @returns the values and the actions of the block
 */
export function useEncryptionState() {
  const words = useLanguage().testi.encryption
  const onServer = isOnServer()
  const [status, setStatus] = useState<EncryptionStatus | null>(null)
  const [sheet, setSheet] = useState(false)
  const [typing, setTyping] = useState(false)
  const [shown, setShown] = useState<string[] | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  /** Reads again where encryption stands. */
  const refresh = () => void window.lume.encryption.status().then(setStatus)
  useEffect(() => {
    if (onServer) refresh()
  }, [onServer])

  /** After a change: close what is open, say what happened, read the state again. */
  const finished = (message: string) => {
    setSheet(false)
    setTyping(false)
    setShown(null)
    setError('')
    setNotice(message)
    refresh()
  }

  /** Takes encryption away after asking. */
  const turnOff = async () => {
    if (!window.confirm(words.turnOffConfirm)) return
    const result = await window.lume.encryption.disable()
    if (result.ok) finished(words.undone)
    else setError(result.errore)
  }

  return { status, sheet, setSheet, typing, setTyping, shown, setShown, notice, error, finished, turnOff }
}
