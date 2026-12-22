import { useState } from 'react'
import { dayWords, warrantyLastDay, type ListedDeadline } from '../../../../shared/deadlines'
import type { WarrantyCard } from '../../../../shared/warranty'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { useNow } from '../common/useNow'
import { DeadlineReminder } from '../sidebar/DeadlineReminder'

/**
 * A warranty that is in a project: where, until when, and in the window the reminder, written only with its own click.
 *
 * @param props.card the warranty
 * @returns the lines
 */
export function WarrantyKept({ card }: { card: WarrantyCard }) {
  const { warranty: words, week } = useLanguage().testi
  const { settings } = useReadyFrame()
  const now = new Date(useNow(60_000))
  const [deadline, setDeadline] = useState<ListedDeadline | null>(null)
  const project = settings.quaderni.find(({ id }) => id === card.projectId)?.nome ?? ''
  const end = warrantyLastDay(card.day, card.months)
  const deadlines = window.lume.deadlines

  /** Finds it among the deadlines, which know how to write a reminder. */
  async function ask() {
    const { items } = (await deadlines?.list()) ?? { items: [] }
    setDeadline(items.find((item) => item.document === card.document && item.projectId === card.projectId) ?? null)
  }

  return (
    <div className="mt-2 space-y-2 text-sm">
      <p>{words.kept(card.document ?? '', project)}</p>
      <p>{new Date(`${end}T23:59:59`) < now ? words.over : words.until(dayWords(end, week.deadlines.locale, now))}</p>
      {deadline ? (
        <DeadlineReminder item={deadline} onClose={() => setDeadline(null)} />
      ) : (
        deadlines && (
          <button type="button" className="btn btn-outline" onClick={() => void ask()}>
            {week.deadlines.remind}
          </button>
        )
      )}
    </div>
  )
}
