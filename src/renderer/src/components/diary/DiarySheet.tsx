import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { foundPages } from '../../../../shared/diary'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { DiaryMemories } from './DiaryMemories'
import { DiaryMonth } from './DiaryMonth'
import { DiaryRow } from './DiaryRow'
import { DiaryToday } from './DiaryToday'
import { DiaryContext } from './diaryState'
import { useDiaryEdits, writeEdit } from './diaryStore'
import { useAskDiary } from './useAskDiary'
import { useDiary } from './useDiary'

/**
 * «Diario» (proposal A of 24/12/2026): two minutes to tell the day, and the pages there are, to search and to open.
 * It asks nothing of the model on its own. No props.
 *
 * @returns the sheet
 */
export function DiarySheet() {
  const { diary: words, week } = useLanguage().testi
  const diary = useDiary()
  const [query, setQuery] = useState('')
  const edits = useDiaryEdits()
  const ask = useAskDiary()
  const list = useRef<HTMLUListElement>(null)
  const pages = diary.pages ?? []
  const found = foundPages(pages, query, week.deadlines.locale)

  /** Opens the page of a day in the list and goes to it, also when a search was hiding it. */
  function openDay(day: string) {
    const page = pages.find((one) => one.day === day)
    if (!page) return
    // ! On screen before it is looked for: the row may come back only now.
    flushSync(() => {
      setQuery('')
      // What was being corrected there stays.
      if (!edits[day]) writeEdit(day, { text: page.text, from: page.text })
    })
    const row = list.current?.querySelector(`[data-day="${day}"]`)
    row?.querySelector('textarea')?.focus({ preventScroll: true })
    row?.scrollIntoView({ block: 'center' })
  }
  return (
    <DiaryContext.Provider value={diary}>
      <Sheet title={words.title} subtitle={window.lume.voice ? words.subtitle : words.subtitleWritten}>
        <div className="space-y-4 text-sm">
          <DiaryToday />
          {diary.problem && (
            // Always in sight: the page it is about may be far down the list.
            <p role="alert" className="sticky top-0 z-10 rounded-lg bg-raised py-2 text-xs text-red-300">
              {diary.problem}
            </p>
          )}
          <DiaryMemories pages={pages} />
          {pages.length > 0 && (
            <section aria-label={words.pages}>
              <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
                <h3 className="text-ui font-semibold">
                  {words.pages} <span className="text-xs font-normal tabular-nums text-white/70">{pages.length}</span>
                </h3>
                {ask && (
                  <button type="button" className="btn btn-outline" onClick={() => void ask()}>
                    {words.askDiary}
                  </button>
                )}
              </div>
              <DiaryMonth onOpen={openDay} />
              <input
                type="search"
                value={query}
                aria-label={words.search}
                placeholder={words.search}
                data-escape-clears=""
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => event.key === 'Escape' && setQuery('')}
                className="field mt-2 w-full"
              />
              {!found.length && <p className="py-3 text-white/70">{words.nothing}</p>}
              <ul ref={list} className="mt-1 divide-y divide-white/10">
                {found.map((page) => (
                  <DiaryRow key={page.day} page={page} />
                ))}
              </ul>
            </section>
          )}
          <p className="text-xs leading-5 text-white/70">{words.note}</p>
        </div>
      </Sheet>
    </DiaryContext.Provider>
  )
}
