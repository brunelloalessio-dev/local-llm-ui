import { useRef, useState } from 'react'
import { ScanText } from 'lucide-react'
import { useLanguage } from '../../language'
import { useMessageBox } from '../chat/conversation'
import { appendLine } from '../../app/useComposer'

/**
 * The small «Aa» button next to an attached photo: reads the text in it with Apple's Vision and adds it to
 * the message. Only where the window has the reader (the Mac); the picture never leaves the computer.
 *
 * @param props.photo the photo as a data URL
 * @returns the button, or nothing where the reader is missing
 */
export function PhotoTextButton({ photo }: { photo: string }) {
  const { casella: labels } = useLanguage().testi
  const { draft, onDraft } = useMessageBox()
  const [state, setState] = useState<'idle' | 'busy' | 'none'>('idle')
  // The newest draft, read when the text arrives: whoever types meanwhile loses nothing.
  const latest = useRef(draft)
  latest.current = draft
  const read = window.lume.readImageText
  // The reader exists only on the Mac: elsewhere the button would always say «no text».
  if (!read || !/Mac/.test(navigator.platform)) return null

  /** Reads the photo and, if there is text, puts it under what is already written. */
  async function readText() {
    if (!read || state === 'busy') return
    setState('busy')
    const text = ((await read([photo]).catch(() => null)) ?? [''])[0]?.trim() ?? ''
    if (text) onDraft(appendLine(latest.current, text))
    setState(text ? 'idle' : 'none')
  }

  const label = state === 'none' ? labels.nessunTesto : labels.leggiTesto
  return (
    <button
      type="button"
      onClick={() => void readText()}
      disabled={state === 'busy'}
      aria-label={label}
      title={label}
      className="grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-40"
    >
      <ScanText size={16} />
    </button>
  )
}
