import { TESTI, type Lingua } from '../../../../shared/lingue/index'
import type { QuickGuide } from './useQuickGuide'

/**
 * The row of the small window about the photographed window: before the question its name, with «Another» and «Take it
 * out»; after an answer «Done, what now?», which photographs it again.
 *
 * @param props.guide the photo and what changes it
 * @param props.language the language of the window
 * @param props.onNext asks for the next step; missing while an answer is being written
 * @returns the row, or nothing when no window was photographed
 */
export function GuideRow({ guide, language, onNext }: { guide: QuickGuide; language: Lingua; onNext?: () => void }) {
  const { quick: words, chat } = TESTI[language]
  const { shot, problem, online } = guide
  if (!shot && !problem) return null
  const ready = shot?.state === 'ready'
  return (
    <div className="border-t border-white/[0.07] px-5 pb-3 pt-3">
      {problem && <p className="mb-2 text-xs text-red-300">{problem}</p>}
      {shot && (
        <div className="flex items-center gap-3">
          {ready && <img src={shot.photo} alt="" className="h-9 w-14 shrink-0 rounded-md object-cover" />}
          <p className="min-w-0 flex-1 truncate text-xs text-white/70">
            {ready ? words.windowOf(shot.window.name) : chat.guide.title(shot.window.name)}
          </p>
          {ready ? (
            <button
              type="button"
              className="btn btn-outline"
              disabled={guide.shooting}
              onClick={() => void guide.pick(1)}
            >
              {words.anotherWindow}
            </button>
          ) : (
            <button type="button" className="btn btn-solid" disabled={!onNext || guide.shooting} onClick={onNext}>
              {chat.guide.button}
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={guide.drop}>
            {ready ? words.withoutWindow : chat.guide.over}
          </button>
        </div>
      )}
      {shot && online && <p className="mt-2 text-xs text-amber-100/80">{chat.guide.online(online)}</p>}
    </div>
  )
}
