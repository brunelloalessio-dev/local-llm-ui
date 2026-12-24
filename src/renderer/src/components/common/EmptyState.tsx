import type { ReactNode } from 'react'
import { WaxCandle } from './WaxCandle'

/**
 * A sheet with nothing in it yet: a small candle, a title and the first thing to do.
 *
 * @param props.title what is missing, in a few words
 * @param props.line how to begin
 * @param props.children the buttons that begin, only where the sheet has them
 * @returns the centred message
 * @example <EmptyState title={words.none} line={words.noneHint} />
 */
export function EmptyState({ title, line, children }: { title: string; line: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-2 py-4 text-center">
      <WaxCandle left={0.4} size={64} />
      <p className="mt-3 text-ui font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-balance text-sm text-white/70">{line}</p>
      {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  )
}
