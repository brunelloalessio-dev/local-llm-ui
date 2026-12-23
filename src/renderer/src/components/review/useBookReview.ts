import { useEffect, useRef, useState } from 'react'
import { chapterOfToday, type BookReviewData, type ReviewProblem } from '../../../../shared/bookReview'
import { localDay } from '../../../../shared/dayKey'
import type { OpenBook } from './reviewStore'

/** The part being read, of how many. */
type Part = { at: number; total: number }

/**
 * A book reviewed a chapter at a time. The chapter of today is prepared as soon as it is opened: a chapter turned to by
 * hand waits for its button.
 *
 * @param book - the book
 * @returns the chapters (null while they are read), which one is on screen, what is being read, why it stopped, and the
 * commands
 */
export function useBookReview({ projectId, name }: OpenBook) {
  const api = window.lume.bookReview
  const [data, setData] = useState<BookReviewData | null>(null)
  const [at, setAt] = useState(0)
  const [reading, setReading] = useState(false)
  const [heard, setHeard] = useState<Part>({ at: 1, total: 1 })
  // ! Which part is being read can arrive after the reading ended: alone it does not mean that one is going on.
  const part = reading ? heard : null
  const [problem, setProblem] = useState<ReviewProblem | null>(null)
  const [today] = useState(() => localDay(new Date()))
  const live = useRef(true)

  /** Has a chapter read, and shows it. */
  async function prepare(chapter: string) {
    if (!api) return
    setProblem(null)
    setHeard({ at: 1, total: 1 })
    setReading(true)
    const done = await api.prepare(projectId, name, chapter).catch(() => null)
    if (!live.current) return
    setReading(false)
    if (done) setData({ chapters: done.chapters, book: done.book })
    setProblem(done ? (done.problem ?? null) : 'model')
  }

  // ! `prepare` is called once, for the chapter of today: opening the book is what asks for it.
  const first = useRef(prepare)
  useEffect(() => {
    live.current = true
    const unhear = api?.onPart((one, total) => setHeard({ at: one, total }))
    void api?.read(projectId, name).then((read) => {
      if (!live.current) return
      const place = chapterOfToday(read.chapters, today)
      setData(read)
      setAt(place < 0 ? read.chapters.length : place)
      const chapter = read.chapters[place]
      if (chapter && !chapter.review) void first.current(chapter.key)
    })
    return () => {
      live.current = false
      unhear?.()
      api?.stop()
    }
  }, [api, projectId, name, today])

  const chapters = data?.chapters ?? []
  const chapter = chapters[at]

  return {
    ready: data !== null,
    book: data?.book ?? false,
    chapters,
    at,
    chapter,
    /** Whether this is the chapter for today, and not one turned to by hand. */
    isToday: chapterOfToday(chapters, today) === at,
    part,
    problem,
    goTo: (place: number) => {
      if (part) return
      setProblem(null)
      setAt(Math.min(Math.max(place, 0), chapters.length))
    },
    prepare: () => chapter && void prepare(chapter.key),
    stop: () => api?.stop(),
    /** Takes the cards of the chapter, or lets it go and shows the next one. */
    close: async (how: 'cards' | 'skip') => {
      if (!api || !chapter) return
      const done = await api.close(projectId, name, chapter.key, how).catch(() => null)
      if (!live.current) return
      setProblem(done ? (done.problem ?? null) : 'gone')
      if (!done || done.problem) return
      setData({ chapters: done.chapters, book: done.book })
      if (how === 'skip') setAt(at + 1)
    }
  }
}
