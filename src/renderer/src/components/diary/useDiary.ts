import { useEffect, useState } from 'react'
import type { DiaryAnswer, DiaryPage } from '../../../../shared/diary'
import { useLanguage } from '../../language'

/**
 * The pages of the diary, asked to the computer when it opens.
 *
 * @returns the pages (null while they are read), what went wrong, and `add` and `change`, which say whether it was kept
 */
export function useDiary() {
  const words = useLanguage().testi.diary
  const [pages, setPages] = useState<DiaryPage[] | null>(null)
  const [problem, setProblem] = useState('')
  useEffect(() => {
    let live = true
    void window.lume.diary?.read().then(
      (answer) => {
        if (!live) return
        setPages(answer.pages)
        setProblem(answer.problem ?? '')
      },
      () => live && setPages([])
    )
    return () => {
      live = false
    }
  }, [])

  /** Shows what came of a click. ! Without an answer the text is not kept, and the page has to say so. */
  async function shown(asked: Promise<DiaryAnswer> | undefined): Promise<boolean> {
    const answer = await asked?.catch(() => null)
    setProblem(answer ? (answer.problem ?? '') : words.failed)
    if (!answer || answer.problem) return false
    setPages(answer.pages)
    return true
  }
  return {
    pages,
    problem,
    add: (text: string, day: string) => shown(window.lume.diary?.add(text, day)),
    change: (day: string, text: string) => shown(window.lume.diary?.change(day, text))
  }
}
