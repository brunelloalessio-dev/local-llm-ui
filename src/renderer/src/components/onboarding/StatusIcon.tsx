import { Circle, CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'

/** State of a checklist row: done, to fix, not done yet, in progress. */
export type Status = 'ok' | 'manca' | 'attesa' | 'lavoro'

/**
 * The mark at the start of a checklist row.
 *
 * @param props.status state of the row
 * @returns the icon for that state, with its spoken label
 */
export function StatusIcon({ status }: { status: Status }) {
  const common = { size: 20, strokeWidth: 1.75, className: 'mt-0.5 shrink-0' }
  if (status === 'ok')
    return <CircleCheck {...common} className={`${common.className} text-emerald-400`} aria-label="A posto" />
  if (status === 'manca')
    return <CircleAlert {...common} className={`${common.className} text-[#e7a33a]`} aria-label="Da sistemare" />
  if (status === 'lavoro')
    return (
      <LoaderCircle {...common} className={`${common.className} animate-spin text-white/70`} aria-label="In corso" />
    )
  return <Circle {...common} className={`${common.className} text-white/35`} aria-label="Non ancora fatto" />
}
