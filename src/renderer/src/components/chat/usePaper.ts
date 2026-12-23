import { useState } from 'react'
import { photosOf } from '../../../../shared/attachments'
import { centsText, readAmount } from '../../../../shared/expenses'
import type { PaperCard, PaperDecision } from '../../../../shared/paper'
import type { AutomationResult } from '../../../../shared/types'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'
import { useOpenChat } from './conversation'

/** Where a click sends the paper: to a project, or in the Reminders some days before. */
export type PaperGoes = { projectId: string } | { before: number }

/**
 * The card of a photographed paper: the day and the sum, to correct, and what its clicks do.
 *
 * @param card - what was read
 * @returns the fields with what changes them, what is still in doubt, the photo of the message, and `decide`
 */
export function usePaper(card: PaperCard) {
  const words = useLanguage().testi.paper
  const { mergeSnapshot } = useReadyFrame()
  const { message } = useAnswer()
  const { conversation } = useOpenChat()
  const [form, setForm] = useState({ day: card.day, amount: card.cents === null ? '' : centsText(card.cents) })
  // Once written by hand or tapped, a number is the person's: no more amber.
  const [settled, setSettled] = useState<{ day?: true; amount?: true }>({})
  const messages = conversation?.messages ?? []
  const asked = messages[messages.findIndex(({ id }) => id === message.id) - 1]

  /** Changes a field, which is no longer in doubt. */
  function change(part: Partial<typeof form>) {
    setForm((before) => ({ ...before, ...part }))
    setSettled((before) => ({
      ...before,
      ...(part.day !== undefined && { day: true as const }),
      ...(part.amount !== undefined && { amount: true as const })
    }))
  }

  /**
   * Sends the click, with the day and the sum as they are on the card.
   *
   * @param goes - where the paper goes
   * @returns whether it was done, and why not
   */
  async function decide(goes: PaperGoes): Promise<{ ok: boolean; errore?: string }> {
    const amount = readAmount(form.amount)
    if (form.amount.trim() && amount === null) return { ok: false, errore: words.check }
    const decision: PaperDecision = { day: form.day, cents: amount === null ? null : Math.round(amount * 100), ...goes }
    const done: AutomationResult | null = await window.lume
      .decidiCarta(conversation?.id ?? '', message.id, decision)
      .catch(() => null)
    if (done?.state) mergeSnapshot(done.state)
    return done?.ok ? { ok: true } : { ok: false, errore: done?.errore ?? words.check }
  }

  return {
    form,
    change,
    decide,
    doubts: {
      day: settled.day ? undefined : card.doubts?.day,
      cents: settled.amount ? undefined : card.doubts?.cents
    },
    photo: asked ? photosOf(asked)[card.photo] : undefined
  }
}
