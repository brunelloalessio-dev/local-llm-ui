import { useState } from 'react'
import { localDay } from '../../../../shared/dayKey'
import { DIARY_SECONDS } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { WaxCandle } from '../common/WaxCandle'
import { DiaryDraftEditor } from './DiaryDraftEditor'
import { useDiaryState } from './diaryState'
import { tellDraft, useDiaryDraft, useEarsEnding, writeDraft } from './diaryStore'
import { useDiaryVoice } from './useDiaryVoice'

/**
 * The top of the diary: the candle that lasts two minutes, the words as they are heard, and what was said to correct
 * before it is kept. Where the computer has no ears of its own one writes. No props.
 *
 * @returns the part of the sheet
 */
export function DiaryToday() {
  const words = useLanguage().testi.diary
  const { pages } = useDiaryState()
  // Null until something is being told or written. It outlives the sheet: closing it loses nothing.
  const draft = useDiaryDraft()
  const [today] = useState(() => localDay())
  const ending = useEarsEnding()
  const { listening, left, failed, start, stop } = useDiaryVoice()
  const written = pages?.some(({ day }) => day === today)
  return (
    <section aria-label={words.text} className="text-center">
      <div className="grid h-28 place-items-center">
        <WaxCandle left={listening ? left / DIARY_SECONDS : 1} size={110} />
      </div>
      {listening ? (
        <>
          <p role="status" className="text-sm text-white/70">
            <span aria-hidden="true">{words.left(left)} · </span>
            {words.listening}
          </p>
          <p className="mt-2 max-h-40 overflow-y-auto break-words text-ui">{draft?.text}</p>
          <button type="button" className="btn btn-solid btn-lg mt-3" onClick={stop}>
            {words.stop}
          </button>
        </>
      ) : draft ? (
        <DiaryDraftEditor draft={draft} />
      ) : (
        <>
          <p className="text-lg font-semibold">{written ? words.more : words.ask}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {window.lume.voice && (
              <button
                type="button"
                className="btn btn-solid btn-lg"
                disabled={ending}
                onClick={() => start(tellDraft(localDay()))}
              >
                {words.tell}
              </button>
            )}
            <button
              type="button"
              className={`btn btn-lg ${window.lume.voice ? 'btn-outline' : 'btn-solid'}`}
              onClick={() => writeDraft({ text: '', told: false, day: localDay() })}
            >
              {words.write}
            </button>
          </div>
        </>
      )}
      {failed && <p className="mt-2 text-xs text-amber-100/80">{words.noMic}</p>}
    </section>
  )
}
