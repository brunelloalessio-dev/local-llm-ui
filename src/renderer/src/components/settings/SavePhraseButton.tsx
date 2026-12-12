import { useState } from 'react'
import { useLanguage } from '../../language'

/**
 * «Save in Passwords»: asks the computer to copy the phrase and, on a Mac, to open Apple's Passwords app, where iCloud keeps it
 * on the other devices; elsewhere it only copies. A line under the buttons says what to do next.
 *
 * @param props.words the twelve words of the phrase
 * @returns the button, and the line once pressed
 */
export function SavePhraseButton({ words }: { words: string[] }) {
  const texts = useLanguage().testi.encryption
  const mac = /Mac/.test(navigator.platform)
  const [done, setDone] = useState(false)

  /** The computer copies the phrase and opens Passwords where there is one; the line says what to do next. */
  const save = async () => {
    try {
      setDone(await window.lume.encryption.openPasswords())
    } catch {
      setDone(false)
    }
  }

  return (
    <>
      <button type="button" className="btn btn-outline" disabled={!words.length} onClick={() => void save()}>
        {mac ? texts.savePasswords : texts.savePasswordsOther}
      </button>
      {done && <p className="w-full text-xs leading-5 text-white/60">{mac ? texts.savedMac : texts.savedOther}</p>}
    </>
  )
}
