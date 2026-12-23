import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import { minutesLeft } from '../../../../shared/listen'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { useListeningHere } from './useListening'

/**
 * The bar under a document that is being listened to (proposal A of 23/12/2026): a sentence back, pause, a sentence
 * forward and the speed, with the page the voice is on and how long is left.
 *
 * @returns the bar, or nothing when nobody is listening
 */
export function ListenBar() {
  const listening = useListeningHere()
  const { testi, lingua } = useLanguage()
  const words = testi.listen
  if (!listening?.open) return null
  const { sentences, at, playing, speed } = listening
  const page = sentences[at]?.page
  const last = sentences[sentences.length - 1]?.page
  const minutes = minutesLeft(sentences, at, speed)
  const left = minutes < 60 ? words.left(minutes) : words.leftHours(Math.floor(minutes / 60), minutes % 60)
  const place = page && last ? (listening.book ? words.chapter : words.page)(page, last) : ''
  const pace = speed.toLocaleString(lingua)
  return (
    <div role="group" aria-label={words.bar} className="border-t border-white/10 px-4 py-2">
      <div className="mx-auto flex max-w-2xl items-center justify-center gap-2">
        <Hint text={words.previous}>
          <button type="button" className="btn-icon" aria-label={words.previous} onClick={() => listening.step(-1)}>
            <SkipBack size={18} aria-hidden="true" />
          </button>
        </Hint>
        <button type="button" className="btn btn-solid gap-2" onClick={listening.toggle}>
          {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          {playing ? words.pause : words.play}
        </button>
        <Hint text={words.next}>
          <button type="button" className="btn-icon" aria-label={words.next} onClick={() => listening.step(1)}>
            <SkipForward size={18} aria-hidden="true" />
          </button>
        </Hint>
        <button type="button" className="btn btn-ghost" aria-label={words.speed(pace)} onClick={listening.nextSpeed}>
          {pace}×
        </button>
        <Hint text={words.close}>
          <button type="button" className="btn-icon" aria-label={words.close} onClick={listening.close}>
            <X size={16} aria-hidden="true" />
          </button>
        </Hint>
      </div>
      <p className="mt-1 text-center text-xs text-white/70">
        {listening.silent ? words.silent : [place, left, listening.cut && words.cut].filter(Boolean).join(' · ')}
      </p>
    </div>
  )
}
