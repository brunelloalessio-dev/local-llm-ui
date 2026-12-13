import { type CSSProperties } from 'react'
import { useLanguage } from '../../language'

/**
 * The picture of the third card of the 2.0 story: a repository unfolds line by line, then a card
 * with a change rises and waits for the yes. With «Less motion» everything is already there.
 *
 * @returns the picture
 */
export function StoryCode() {
  const t = useLanguage().testi.news.story
  const rows = [
    <>
      fioca <span className="ml-1.5 text-white/70">⎇ main · {t.changes}</span>
    </>,
    <>&nbsp;&nbsp;├ src/</>,
    <>&nbsp;&nbsp;├ test/</>,
    <>
      &nbsp;&nbsp;└ <span className="text-accent">{t.newChat}</span>
    </>
  ]
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 text-left font-mono text-xs" aria-hidden="true">
      <div className="leading-6">
        {rows.map((row, i) => (
          <div key={i} className="storia-riga" style={{ '--i': i } as CSSProperties}>
            {row}
          </div>
        ))}
      </div>
      <div className="storia-proposta rounded-2xl border border-white/10 bg-overlay px-3 py-2.5">
        <div className="text-emerald-300">+ return ok</div>
        <div className="text-red-300">- return null</div>
        <div className="mt-2 flex gap-1.5 font-sans">
          <span className="rounded-full bg-cream px-2.5 py-0.5 text-cream-ink">{t.apply}</span>
          <span className="rounded-full border border-white/20 px-2.5 py-0.5">{t.remember}</span>
          <span className="rounded-full px-2.5 py-0.5 text-white/70">{t.no}</span>
        </div>
      </div>
    </div>
  )
}
