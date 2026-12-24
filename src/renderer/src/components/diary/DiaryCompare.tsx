import { useLanguage } from '../../language'

/**
 * What was told as it was said and as the model put it in order, to take or to leave.
 *
 * @param props.before the words as they were said
 * @param props.after the same words in order
 * @param props.onChoice called with true to take the second, false to stay with the first
 * @returns the two texts and the two buttons
 */
export function DiaryCompare(props: { before: string; after: string; onChoice: (take: boolean) => void }) {
  const words = useLanguage().testi.dettatura
  return (
    <div role="status" className="space-y-2 text-left">
      <p className="text-xs text-white/70">{words.tidyBefore}</p>
      <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words">{props.before}</p>
      <p className="text-xs text-white/70">{words.tidyAfter}</p>
      <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words">{props.after}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="btn btn-solid" onClick={() => props.onChoice(true)}>
          {words.tidyUse}
        </button>
        <button type="button" className="btn btn-outline" onClick={() => props.onChoice(false)}>
          {words.tidyKeep}
        </button>
      </div>
    </div>
  )
}
