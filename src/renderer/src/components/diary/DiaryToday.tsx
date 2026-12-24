import { useState } from 'react'
import { localDay } from '../../../../shared/dayKey'
import { DIARY_PAGE_MAX, DIARY_SECONDS } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { WaxCandle } from '../common/WaxCandle'
import { useDiaryState } from './diaryState'
import { useDiaryVoice } from './useDiaryVoice'

/**
 * The top of the diary: the candle that lasts two minutes, the words as they are heard, and what was said to correct
 * before it is kept. Where the computer has no ears of its own one writes. No props.
 *
 * @returns the part of the sheet
 */
export function DiaryToday() {
  const words = useLanguage().testi.diary
  const { pages, add } = useDiaryState()
  // Null until something is being told; an empty text is a page still to write.
  const [text, setText] = useState<string | null>(null)
  const [today] = useState(() => localDay())
  const { listening, left, failed, start, stop } = useDiaryVoice(setText)
  const written = pages?.some(({ day }) => day === today)

  /** Keeps what was said. The text stays on screen when it was not. */
  const keep = async () => {
    if (text?.trim() && (await add(text))) setText(null)
  }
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
          <p className="mt-2 max-h-40 overflow-y-auto break-words text-ui">{text}</p>
          <button type="button" className="btn btn-solid btn-lg mt-3" onClick={stop}>
            {words.stop}
          </button>
        </>
      ) : text !== null ? (
        <>
          <textarea
            value={text}
            maxLength={DIARY_PAGE_MAX}
            rows={6}
            aria-label={words.text}
            placeholder={words.text}
            onChange={(event) => setText(event.target.value)}
            className="field w-full resize-y text-left"
          />
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn btn-solid" disabled={!text.trim()} onClick={() => void keep()}>
              {words.keep}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setText(null)}>
              {words.drop}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-lg font-semibold">{written ? words.more : words.ask}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {window.lume.voice && (
              <button
                type="button"
                className="btn btn-solid btn-lg"
                onClick={() => {
                  setText('')
                  start()
                }}
              >
                {words.tell}
              </button>
            )}
            <button
              type="button"
              className={`btn btn-lg ${window.lume.voice ? 'btn-outline' : 'btn-solid'}`}
              onClick={() => setText('')}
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
