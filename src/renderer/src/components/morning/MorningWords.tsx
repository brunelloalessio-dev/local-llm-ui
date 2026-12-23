import { useLanguage } from '../../language'
import { useMorningPage } from './morningContext'

/**
 * The two lines of the model, or the button that asks for them. No props.
 *
 * @returns the top of the sheet
 */
export function MorningWords() {
  const words = useLanguage().testi.morning
  const { data, writing, problem, write } = useMorningPage()
  if (data?.lines)
    return (
      <>
        <p className="break-words text-ui">{data.lines}</p>
        <p className="text-xs text-white/70">{words.byModel}</p>
      </>
    )
  return (
    <div role="status">
      <button type="button" onClick={write} disabled={writing} className="btn btn-outline">
        {writing ? words.writing : words.write}
      </button>
      {problem && <p className="mt-2 text-xs text-white/70">{words.problems[problem]}</p>}
    </div>
  )
}
