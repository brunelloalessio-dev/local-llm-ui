import { useState } from 'react'
import { foundPages } from '../../../../shared/diary'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { DiaryRow } from './DiaryRow'
import { DiaryToday } from './DiaryToday'
import { DiaryContext } from './diaryState'
import { useDiary } from './useDiary'

/**
 * «Diario» (proposal A of 24/12/2026): two minutes to tell the day, and the pages there are, to search and to open.
 * It asks nothing of the model. No props.
 *
 * @returns the sheet
 */
export function DiarySheet() {
  const { diary: words, week } = useLanguage().testi
  const diary = useDiary()
  const [query, setQuery] = useState('')
  const pages = diary.pages ?? []
  const found = foundPages(pages, query, week.deadlines.locale)
  return (
    <DiaryContext.Provider value={diary}>
      <Sheet title={words.title} subtitle={words.subtitle}>
        <div className="space-y-4 text-sm">
          <DiaryToday />
          {diary.problem && (
            <p role="alert" className="text-xs text-red-300">
              {diary.problem}
            </p>
          )}
          {pages.length > 0 && (
            <section aria-label={words.pages}>
              <h3 className="text-ui font-semibold">
                {words.pages} <span className="text-xs font-normal tabular-nums text-white/70">{pages.length}</span>
              </h3>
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
              <ul className="mt-1 divide-y divide-white/10">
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
