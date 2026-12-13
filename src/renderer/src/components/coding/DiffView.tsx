import { useLanguage } from '../../language'

/** The colour of a row by its mark: added, removed, the same. */
const TONE: Record<string, string> = {
  '+': 'bg-emerald-400/10 text-emerald-400',
  '-': 'bg-red-300/10 text-red-300',
  ' ': 'text-white/70'
}

/**
 * The diff of a Coding card: removed lines in red and added ones in green, each with its number, a
 * few lines of context, and the long equal runs folded into one quiet line.
 *
 * @param props.diff the rows made by `lineDiff` (an older card may have plain `+`/`-` lines)
 * @param props.wrap long lines go to a new line, for prose, instead of scrolling
 * @returns the rows; the added and removed ones carry `data-changed`
 */
export function DiffView({ diff, wrap = false }: { diff: string; wrap?: boolean }) {
  const words = useLanguage().testi.coding.card
  return (
    <>
      {diff.split('\n').map((row, index) => {
        const folded = /^([@~])(\d+)$/.exec(row)
        if (folded) {
          const count = Number(folded[2])
          return (
            <code key={index} className="block py-0.5 pl-12 text-white/50">
              {folded[1] === '@' ? words.sameLines(count) : words.moreRows(count)}
            </code>
          )
        }
        const parts = /^([-+ ])(\d+)\t(.*)$/.exec(row)
        // * A card written before the numbered diff: the line as it was, coloured by its first sign.
        const mark = parts?.[1] ?? (row.startsWith('+') ? '+' : row.startsWith('-') ? '-' : ' ')
        return (
          <code
            key={index}
            data-changed={mark === ' ' ? undefined : true}
            className={`flex ${wrap ? 'whitespace-pre-wrap' : 'whitespace-pre'} ${TONE[mark]}`}
          >
            <span aria-hidden="true" className="w-10 shrink-0 select-none pr-2 text-right text-white/50">
              {parts?.[2] ?? ''}
            </span>
            <span className="w-4 shrink-0 select-none">{parts ? mark.trim() : ''}</span>
            <span className="min-w-0">{parts ? parts[3] : row}</span>
          </code>
        )
      })}
    </>
  )
}
