import { useRef } from 'react'
import { localDay } from '../../../../shared/dayKey'
import { pageDay } from '../../../../shared/diary'
import { useLanguage } from '../../language'
import { DiaryCompare } from './DiaryCompare'
import { useDiaryState } from './diaryState'
import { useEarsEnding, writeDraft, type DiaryDraft } from './diaryStore'
import { useDiaryTidy } from './useDiaryTidy'

/**
 * What was told or written and is still to keep: to correct, to put in order, to keep or to throw away.
 *
 * @param props.draft the words
 * @returns the text field with its buttons, or the comparison with the tidied text
 */
export function DiaryDraftEditor({ draft }: { draft: DiaryDraft }) {
  const { diary: words, dettatura } = useLanguage().testi
  const { add } = useDiaryState()
  const tidy = useDiaryTidy(draft)
  // The last words are still coming: what is written or kept now would be covered, or kept twice.
  const ending = useEarsEnding()
  // Told just before midnight, it still goes on the day it was begun.
  const label = pageDay(draft.day) === localDay() ? words.text : words.textYesterday

  // ! Two quick clicks would write the words twice: the second finds the first still on its way.
  const keeping = useRef(false)
  /** Keeps what was said. The text stays on screen when it was not. */
  const keep = async () => {
    if (keeping.current || !draft.text.trim()) return
    keeping.current = true
    if (await add(draft.text, draft.day)) writeDraft(null)
    keeping.current = false
  }
  if (tidy.after)
    return (
      <DiaryCompare
        before={draft.text}
        after={tidy.after}
        onChoice={(take) => {
          if (take) writeDraft({ ...draft, text: tidy.after })
          tidy.leave()
        }}
      />
    )
  return (
    <>
      <textarea
        value={draft.text}
        disabled={ending}
        rows={6}
        aria-label={label}
        placeholder={label}
        onChange={(event) => writeDraft({ ...draft, text: event.target.value })}
        className="field w-full resize-y text-left"
      />
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          className="btn btn-solid"
          disabled={ending || !draft.text.trim()}
          onClick={() => void keep()}
        >
          {words.keep}
        </button>
        {(tidy.offered || tidy.working) && (
          <button type="button" className="btn btn-outline" disabled={ending || tidy.working} onClick={tidy.ask}>
            {tidy.working ? dettatura.tidying : words.tidy}
          </button>
        )}
        <button type="button" className="btn btn-ghost" disabled={ending} onClick={() => writeDraft(null)}>
          {words.drop}
        </button>
      </div>
      {tidy.problem && (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {tidy.problem}
        </p>
      )}
    </>
  )
}
