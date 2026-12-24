import { useState } from 'react'
import { localDay } from '../../../../shared/dayKey'
import { dayWords, daysTo } from '../../../../shared/deadlines'
import type { DiaryPage } from '../../../../shared/diary'
import { DIARY_PAGE_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'
import { useDiaryState } from './diaryState'

/**
 * A page of the diary: its day and its first lines; a click opens it, to read, correct or delete.
 *
 * @param props.page the page
 * @returns the row of the list
 */
export function DiaryRow({ page }: { page: DiaryPage }) {
  const { diary: words, week } = useLanguage().testi
  const { change } = useDiaryState()
  const [text, setText] = useState<string | null>(null)
  const [now] = useState(() => new Date())
  const ago = -daysTo(page.day, now)
  const said = dayWords(page.day, week.deadlines.locale, now)
  const name =
    page.day === localDay(now) ? `${words.today} · ${said}` : ago === 1 ? `${words.yesterday} · ${said}` : said

  /** Writes the page again; empty, it goes away. */
  const save = async (next: string) => {
    if (await change(page.day, next)) setText(null)
  }
  if (text === null)
    return (
      <li>
        <button
          type="button"
          className="w-full rounded-lg px-2 py-2 text-left hover:bg-white/5"
          onClick={() => setText(page.text)}
        >
          <span className="block">{name}</span>
          <span className="line-clamp-2 break-words text-xs text-white/70">{page.text}</span>
        </button>
      </li>
    )
  return (
    <li className="space-y-2 px-2 py-2">
      <p>{name}</p>
      <textarea
        value={text}
        maxLength={DIARY_PAGE_MAX}
        rows={8}
        aria-label={words.edit}
        onChange={(event) => setText(event.target.value)}
        className="field w-full resize-y"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-solid"
          disabled={!text.trim() || text === page.text}
          onClick={() => void save(text)}
        >
          {words.save}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setText(null)}>
          {words.cancel}
        </button>
        <button
          type="button"
          className="btn btn-ghost ml-auto text-red-300"
          onClick={() => window.confirm(words.confirmRemove(said)) && void save('')}
        >
          {words.remove}
        </button>
      </div>
    </li>
  )
}
