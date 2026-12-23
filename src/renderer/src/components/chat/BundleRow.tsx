import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { corrected, type BundleAction } from '../../../../shared/bundle'
import { useLanguage } from '../../language'
import { BundleEdit } from './BundleEdit'
import { shortWhen } from './eventLines'
import type { BundlePicks } from './useBundle'

/**
 * One thing of the card: its tick, what it is and when; pressed, it opens to be corrected. Afterwards it says whether
 * it was done, or why not.
 *
 * @param props.action the thing
 * @param props.index its place on the card
 * @param props.picks the ticks and the corrections
 * @returns the row
 */
export function BundleRow({ action, index, picks }: { action: BundleAction; index: number; picks: BundlePicks }) {
  const { bundle: words, calendar } = useLanguage().testi
  const [open, setOpen] = useState(false)
  // What the click would do, so that a row never shows less than what will happen.
  const now = corrected(action, { index, ...picks.edits[index] }) ?? action
  const [name, more] = describe(now)
  const { state, problem } = action
  const done = state === 'done'
  const below = done ? result(now) : (problem ?? more)

  /** @returns the name of the thing, and the line under it */
  function describe(one: BundleAction): [string, string] {
    if (one.kind === 'message') return [words.message, `${words.messageHint}: ${one.text}`]
    if (one.kind === 'list') return [words.list(one.list), one.items.join(', ')]
    const { title, reminder, location } = one.proposal
    const when = [shortWhen(one.proposal, calendar.event), location].filter(Boolean).join(' · ')
    return [reminder ? words.reminder(title) : words.event(title), when]
  }

  /** @returns what happened to a thing that was done */
  function result(one: BundleAction): string {
    if (one.kind === 'message') return words.copied
    if (one.kind === 'list') return words.listed(one.items.length)
    const { reminder, opensFile } = one.proposal
    return reminder ? calendar.event.reminder.added : opensFile ? calendar.event.opened : calendar.event.added
  }

  return (
    <li className="py-1">
      <div className="flex items-start gap-2">
        {done ? (
          <Check size={16} className="mt-2 shrink-0 text-emerald-400" aria-hidden="true" />
        ) : state === 'failed' ? (
          <X size={16} className="mt-2 shrink-0 text-red-300" aria-hidden="true" />
        ) : null}
        {!done && (
          <input
            type="checkbox"
            aria-label={name}
            className="mt-2 size-4 shrink-0 accent-cream"
            checked={picks.chosen.includes(index)}
            disabled={picks.busy}
            onChange={() => picks.toggle(index)}
          />
        )}
        <button
          type="button"
          disabled={done || picks.busy}
          aria-expanded={done ? undefined : open}
          aria-label={done ? undefined : words.open(name)}
          onClick={() => setOpen(!open)}
          className="min-h-9 min-w-0 flex-1 rounded-md px-1 py-1 text-left hover:bg-white/5 disabled:hover:bg-transparent"
        >
          <span className="block break-words text-sm">{name}</span>
          <span
            className={`block whitespace-pre-line break-words text-xs ${state === 'failed' ? 'text-red-300' : 'text-white/70'}`}
          >
            {below}
          </span>
        </button>
      </div>
      {open && !done && <BundleEdit action={action} index={index} picks={picks} />}
    </li>
  )
}
