import { useState } from 'react'
import { warrantyLastDay } from '../../../../shared/deadlines'
import { centsText, readAmount } from '../../../../shared/expenses'
import type { WarrantyCard } from '../../../../shared/warranty'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'
import { useOpenChat } from './conversation'

/**
 * The fields of the card of a warranty, and what its two buttons do.
 *
 * @param card - what was read from the receipt
 * @returns the fields with what changes them, the projects to choose from, the last day, and `decide`
 */
export function useWarrantyForm(card: WarrantyCard) {
  const words = useLanguage().testi.warranty
  const { settings, mergeSnapshot } = useReadyFrame()
  const { message } = useAnswer()
  const { conversation } = useOpenChat()
  const [now] = useState(() => new Date())
  const [form, setForm] = useState({
    what: card.what,
    day: card.day,
    amount: card.cents === null ? '' : centsText(card.cents),
    months: String(card.months),
    projectId: conversation?.quadernoId ?? settings.quaderni[0]?.id ?? ''
  })
  const [problem, setProblem] = useState('')
  // A number tapped, or written by hand, is the person's: no more amber.
  const [doubts, setDoubts] = useState(card.doubts ?? {})

  /**
   * Sends what is on the card, or drops it.
   *
   * @param keep - true to put it in the project
   */
  async function decide(keep: boolean) {
    const { projectId, what, day, months } = form
    const amount = readAmount(form.amount)
    // ! An amount nobody can read is said, not thrown away in silence.
    if (keep && form.amount.trim() && amount === null) return setProblem(words.check)
    const cents = amount === null ? null : Math.round(amount * 100)
    const purchase = keep ? { projectId, what, day, cents, months: Number(months) } : null
    const done = await window.lume.decidiGaranzia(conversation?.id ?? '', message.id, purchase).catch(() => null)
    setProblem(done?.ok ? '' : (done?.errore ?? words.check))
    if (done?.state) mergeSnapshot(done.state)
  }

  return {
    form,
    change: (part: Partial<typeof form>) => {
      setForm({ ...form, ...part })
      setDoubts({
        ...doubts,
        ...(part.day !== undefined && { day: undefined }),
        ...(part.amount !== undefined && { cents: undefined })
      })
    },
    doubts,
    projects: settings.quaderni.map(({ id, nome }): [string, string] => [id, nome]),
    end: form.day && warrantyLastDay(form.day, Number(form.months)),
    now,
    problem,
    decide
  }
}
