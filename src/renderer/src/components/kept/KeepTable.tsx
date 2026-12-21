import { useLanguage } from '../../language'
import { useKeep } from './useKeep'

/**
 * «Keep» on the bar of a table: puts it in the collection, once. When it cannot be kept the button says why.
 *
 * @param props.cells gives the text of the cells as shown now, heading first
 * @returns the button, or nothing where there is no chat to keep from
 */
export function KeepTable({ cells }: { cells: () => string[][] }) {
  const words = useLanguage().testi.kept
  const { can, kept, closed, problem, keep } = useKeep()
  if (!can) return null
  return (
    <>
      <button
        type="button"
        disabled={closed}
        onClick={() => void keep({ kind: 'table', name: '', grid: cells() })}
        className="text-white min-h-9 py-1 text-sm rounded-md px-2 hover:bg-white/10 hover:text-white"
      >
        {kept ? words.done : words.keep}
      </button>
      {problem && (
        <span role="alert" className="self-center text-xs text-red-300">
          {problem}
        </span>
      )}
    </>
  )
}
