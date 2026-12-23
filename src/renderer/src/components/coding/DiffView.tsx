import { Fragment, useContext, useMemo } from 'react'
import { changedWords, type RowPart } from '../../../../shared/wordDiff'
import { DoubtsContext } from './doubts'
import { useLanguage } from '../../language'

/** The colour of a row by its mark: added, removed, the same. */
const TONE: Record<string, string> = {
  '+': 'bg-emerald-400/10 text-emerald-400',
  '-': 'bg-red-300/10 text-red-300',
  ' ': 'text-white'
}

/** The words that changed inside a replaced row: a stronger shade and an underline, so colour is not the only sign. */
const WORD_TONE: Record<string, string> = {
  '+': 'rounded-sm bg-emerald-400/30 underline decoration-1 underline-offset-2',
  '-': 'rounded-sm bg-red-300/30 underline decoration-1 underline-offset-2'
}

/**
 * The diff of a Coding card: removed lines in red and added ones in green, each with its number, a
 * few lines of context, and the long equal runs folded into one quiet line.
 *
 * @param props.diff the rows made by `lineDiff` (an older card may have plain `+`/`-` lines)
 * @param props.prose the text is prose: long lines go to a new line instead of scrolling, and in a replaced
 *   row the words that changed are marked
 * Inside a `DoubtsContext` with a file, the doubts about a row are under it.
 * @returns the rows; the added and removed ones carry `data-changed`
 */
export function DiffView({ diff, prose = false }: { diff: string; prose?: boolean }) {
  const words = useLanguage().testi.coding.card
  const under = useContext(DoubtsContext)?.under
  const inside = useMemo(() => (prose ? changedWords(diff) : new Map<number, RowPart[]>()), [diff, prose])
  return (
    <>
      {diff.split('\n').map((row, index) => {
        const folded = /^([@~])(\d+)$/.exec(row)
        if (folded) {
          const count = Number(folded[2])
          return (
            <code key={index} className="block py-0.5 pl-12 text-white/70">
              {folded[1] === '@' ? words.sameLines(count) : words.moreRows(count)}
            </code>
          )
        }
        const parts = /^([-+ ])(\d+)\t(.*)$/s.exec(row)
        // * A card written before the numbered diff: the line as it was, coloured by its first sign.
        const mark = parts?.[1] ?? (row.startsWith('+') ? '+' : row.startsWith('-') ? '-' : ' ')
        const line = (
          <code
            key={index}
            data-changed={mark === ' ' ? undefined : true}
            className={`flex ${prose ? 'whitespace-pre-wrap' : 'whitespace-pre'} ${TONE[mark]}`}
          >
            <span aria-hidden="true" className="w-10 shrink-0 select-none pr-2 text-right text-white/70">
              {parts?.[2] ?? ''}
            </span>
            <span className="w-4 shrink-0 select-none">{parts ? mark.trim() : ''}</span>
            <span className="min-w-0">
              {inside.get(index)
                ? inside.get(index)!.map((piece, at) =>
                    piece.changed ? (
                      <mark key={at} className={`bg-transparent text-inherit ${WORD_TONE[mark]}`}>
                        {piece.text}
                      </mark>
                    ) : (
                      piece.text
                    )
                  )
                : parts
                  ? parts[3]
                  : row}
            </span>
          </code>
        )
        const doubt = under?.(row)
        return doubt ? (
          <Fragment key={index}>
            {line}
            {doubt}
          </Fragment>
        ) : (
          line
        )
      })}
    </>
  )
}
