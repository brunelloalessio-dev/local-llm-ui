import { useLanguage } from '../../language'
import type { DiffDoubt } from '../../../../shared/diffReview'

/**
 * A doubt under its line, with «Fix», which asks for it in the chat, and «It's fine», which takes it away.
 *
 * @param props.doubt the doubt
 * @param props.onFix sends the request; missing while an answer is being written
 * @param props.onDrop takes it away
 * @returns the note
 */
export function DoubtNote(props: { doubt: DiffDoubt; onFix?: () => void; onDrop: () => void }) {
  const { doubt, onFix, onDrop } = props
  const words = useLanguage().testi.coding.review
  return (
    <div className="sticky left-0 my-1 ml-12 mr-2 max-w-md rounded-xl border border-white/10 bg-overlay px-3 py-2 font-sans text-sm">
      <p className="whitespace-normal text-amber-100/80">{doubt.text}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="btn btn-outline" disabled={!onFix} onClick={onFix}>
          {words.fix}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onDrop}>
          {words.fine}
        </button>
      </div>
    </div>
  )
}
