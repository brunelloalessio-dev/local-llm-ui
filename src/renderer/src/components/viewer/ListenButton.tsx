import { Headphones } from 'lucide-react'
import { useLanguage } from '../../language'
import { useListeningHere } from './useListening'

/**
 * «Listen», on top of a document: it opens the bar and begins, from where this device got to.
 *
 * @returns the button, or nothing while the bar is there
 */
export function ListenButton() {
  const listening = useListeningHere()
  const words = useLanguage().testi.listen
  if (!listening || listening.open) return null
  return (
    <button type="button" className="btn btn-outline gap-2" onClick={listening.begin}>
      <Headphones size={15} aria-hidden="true" />
      {listening.resumes ? words.resume : words.start}
    </button>
  )
}
