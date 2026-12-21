import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { usePdfCardState } from '../chat/usePdfCard'
import type { PageArt } from './pageArt'
import { usePageDrawing } from './pageArt'
import { SignatureBox } from './SignatureBox'

/** Longest side the big page is drawn at. */
const PAGE_SIDE = 1800

/**
 * One big page of the card with the signature on it, and under it what can be done: turn the page, put the
 * signature here too or take it off, draw it again, save.
 *
 * @param props.place the page of the card
 * @param props.art what the page is drawn from, null while it opens
 * @returns the page and its bar
 */
export function SignPage({ place, art }: { place: number; art: PageArt | null }) {
  const { testi } = useLanguage()
  const words = testi.pdf
  const { pages, stamps, waiting, problem, answer } = usePdfCardState()
  const canvas = useRef<HTMLCanvasElement>(null)
  const size = usePageDrawing(canvas, art, pages[place], PAGE_SIDE)
  const ratio = size ? size.width / size.height : 0
  const kept = pages.flatMap((page, index) => (page.removed ? [] : [index]))
  const now = kept.indexOf(place)
  const here = stamps.places[place]
  const { landed, put } = stamps

  // The first signature lands by itself on the page it was asked for: the person only has to move it.
  useEffect(() => {
    if (ratio && !landed) put(place, ratio)
  }, [ratio, landed, put, place])

  /** An arrow to another page. */
  const arrow = (to: number | undefined, name: string, Icon: typeof ChevronLeft) => (
    <Hint text={name}>
      <button
        type="button"
        className="btn-icon"
        aria-label={name}
        disabled={to === undefined}
        onClick={() => to !== undefined && stamps.show(to)}
      >
        <Icon size={18} />
      </button>
    </Hint>
  )

  return (
    <>
      <div className="min-h-0 flex-1 p-4 [container-type:size]">
        <div className="grid h-full place-items-center">
          <div
            className="relative"
            style={{ aspectRatio: ratio || 0.7, width: `min(100cqw, ${(ratio || 0.7) * 100}cqh)` }}
          >
            <canvas ref={canvas} aria-hidden="true" className="h-full w-full rounded-sm" />
            <SignatureBox place={place} />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-4 py-3">
        {kept.length > 1 && (
          <div className="flex items-center gap-1 text-sm tabular-nums">
            {arrow(kept[now - 1], testi.chat.viewer.previous, ChevronLeft)}
            {testi.chat.viewer.page(now + 1, kept.length)}
            {arrow(kept[now + 1], testi.chat.viewer.next, ChevronRight)}
          </div>
        )}
        <button
          type="button"
          className="btn btn-outline"
          disabled={!ratio}
          onClick={() => (here ? stamps.takeOff(place) : put(place, ratio))}
        >
          {here ? words.sign.takeOff : Object.keys(stamps.places).length ? words.sign.here : words.sign.hereFirst}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => stamps.usePicture(null)}>
          {words.sign.redo}
        </button>
        <p className="min-w-0 flex-1 text-xs text-white/70">
          {problem ? <span className="text-red-300">{problem}</span> : words.sign.drawing}
          {stamps.keptNote && ` ${words.sign.notKept}`}
        </p>
        <button type="button" className="btn btn-solid" disabled={waiting} onClick={() => void answer('salva')}>
          {words.save}
        </button>
      </div>
    </>
  )
}
