import { useEffect, type RefObject } from 'react'
import { hintEscapes } from '../components/common/hintEscape'

/**
 * Esc stops the answer or the summary. An open sheet, menu or field closes first: Esc is theirs.
 *
 * @param settingsRef - true while something is open over the chat
 * @param streamingRef - the reply being written, if any
 * @param compactingRef - true while a summary is being written
 */
export function useEscapeToStop(
  settingsRef: RefObject<boolean>,
  streamingRef: RefObject<unknown>,
  compactingRef: RefObject<boolean>
) {
  useEffect(() => {
    /** Stops the answer or the summary when Esc belongs to nobody else. */
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      if (event.defaultPrevented && !hintEscapes.has(event)) return
      if (settingsRef.current || event.target instanceof HTMLInputElement) return
      if (streamingRef.current || compactingRef.current) window.lume.stopChat()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- a ref handed in from outside never changes
  }, [])
}

/**
 * Tells the page which language it is in. What is not a component, such as the bridge to the
 * computer, reads the language from here.
 *
 * @param language - the language in use
 * @param settled - true once the settings are known and the choice can be remembered
 */
export function useDocumentLanguage(language: string, settled: boolean) {
  useEffect(() => {
    document.documentElement.lang = language
    // The splash screen of the next opening is drawn before the settings arrive.
    if (settled) localStorage.setItem('lume-lingua', language)
  }, [language, settled])
}
