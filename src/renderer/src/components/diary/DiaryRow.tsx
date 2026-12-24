import { useState } from 'react'
import { localDay } from '../../../../shared/dayKey'
import { dayWords, daysTo } from '../../../../shared/deadlines'
import { rebased, type DiaryPage } from '../../../../shared/diary'
import { useLanguage } from '../../language'
import { useDiaryState } from './diaryState'
import { useDiaryEdits, writeEdit } from './diaryStore'

/**
 * A page of the diary: its day and its first lines; a click opens it, to read, correct or delete.
 *
 * @param props.page the page
 * @returns the row of the list
 */
export function DiaryRow({ page }: { page: DiaryPage }) {
  const { diary: words, week } = useLanguage().testi
  const { change } = useDiaryState()
  const edit = useDiaryEdits()[page.day]
  // ! Something may have been added to the page while it was open here: it comes into the box, or «Save» would delete it.
  const text = edit ? rebased(edit.text, edit.from, page.text) : null
  const [now] = useState(() => new Date())
  const ago = -daysTo(page.day, now)
  const said = dayWords(page.day, week.deadlines.locale, now)
  const name =
    page.day === localDay(now) ? `${words.today} · ${said}` : ago === 1 ? `${words.yesterday} · ${said}` : said

  /** Opens the page, writes in it, or closes it with null. */
  const setText = (next: string | null) => writeEdit(page.day, next === null ? null : { text: next, from: page.text })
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
    <li data-day={page.day} className="space-y-2 px-2 py-2">
      <p>{name}</p>
      <textarea
        value={text}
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
