import { useEffect, useState } from 'react'
import { useCloseSheet } from '../common/closeSheet'
import { showDiary } from '../diary/diaryStore'
import { showMorning } from '../morning/morningStore'
import { DIARY_ID, MORNING_ID, type ReadyAutomation } from '../../../../shared/automations'
import { type AutomationResult } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useAutomations } from './automationsState'
import { draftChanged, newDraft, type Draft } from './automationDraft'

/**
 * The sheet's state: the list, or the draft open in the form, and the calls to the computer.
 *
 * @returns what the list and the form read
 */
export function useAutomationSheet() {
  const host = useAutomations()
  const { testi } = useLanguage()
  const close = useCloseSheet()
  const texts = testi.automations
  // A proposal from the chat opens straight in the form, as a new automation switched on.
  const [draft, setDraft] = useState<Draft | null>(() =>
    host.seed ? { ...newDraft(), ...host.seed, nome: host.seed.nome, attiva: true } : null
  )
  const [errorText, setErrorText] = useState('')
  // Kept here, not in the list: coming back from a ready-made one must not fold them away again.
  const [browsing, setBrowsing] = useState(false)
  // One put out while the sheet is open stays in its place: its candle must not vanish under the finger.
  const [putOut, setPutOut] = useState<ReadonlySet<string>>(new Set())
  const [, setMinute] = useState(0)

  // Today and tomorrow change with the time, also while the sheet is open.
  useEffect(() => {
    const timer = window.setInterval(() => setMinute((n) => n + 1), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  /** Runs an automation operation and shows its error in the sheet. */
  const ask = (operation: () => Promise<AutomationResult>) => runAsk(operation, host.onState, setErrorText, texts)
  /** Shows the sheet with this draft, or closes it with null. */
  const show = (next: Draft | null) => {
    setErrorText('')
    setDraft(next)
  }
  /** Opens the sheet an automation is for in place of this one. @returns false when it writes a chat instead */
  const openSheet = (id: string): boolean => {
    const show =
      id === MORNING_ID && window.lume.morning ? showMorning : id === DIARY_ID && window.lume.diary && showDiary
    if (!show) return false
    close()
    show(true)
    return true
  }
  /** Says that the last run was looked at. Without the computer nothing changes: it stays in its group. */
  const markSeen = (id: string) => void ask(() => window.lume.vistaAutomazione(id))
  /** The same for all those that wait, one after the other: it stops at the first the computer does not answer. */
  const markAllSeen = async () => {
    for (const { id, unseen } of host.automations)
      if (unseen && !(await ask(() => window.lume.vistaAutomazione(id)))) return
  }
  const saved = draft ? host.automations.find((automation) => automation.id === draft.id) : undefined
  const changed = draft ? draftChanged(draft, saved, texts) : false
  /** Saves the draft being edited; resolves false when there is none. */
  const save = () => (draft ? saveDraft(draft, texts, setErrorText, ask) : Promise.resolve(false))
  return {
    ...host,
    texts,
    modi: testi.casella.modi,
    errorText,
    putOut,
    browsing,
    setBrowsing,
    draft,
    ask,
    show,
    saved,
    changed,
    toggleCandle: (automation: ReadyAutomation) => {
      if (automation.attiva) setPutOut((before) => new Set([...before, automation.id]))
      void ask(() => window.lume.salvaAutomazione({ ...automation, attiva: !automation.attiva }))
    },
    update: <C extends keyof Draft>(field: C, value: Draft[C]) => {
      if (!draft) return
      setErrorText('')
      setDraft({ ...draft, [field]: value })
    },
    save,
    markSeen,
    markAllSeen,
    /** Runs one from the list, as it is saved. */
    runAgain: (automation: ReadyAutomation) =>
      tryDraft({
        readOnly: true,
        changed: false,
        save,
        draft: automation,
        ask,
        onOpenChat: host.onOpenChat,
        openSheet,
        onStarted: () => markSeen(automation.id)
      }),
    tryNow: () =>
      tryDraft({ readOnly: host.readOnly, changed, save, draft, ask, onOpenChat: host.onOpenChat, openSheet })
  }
}

/**
 * Runs an operation, keeps the new state and shows what went wrong.
 *
 * @param operation - call to make
 * @param onState - receives the state the computer sent back
 * @param setErrorText - where the error is written
 * @param texts - words of the screen
 * @returns the result if it went well, otherwise null
 */
async function runAsk(
  operation: () => Promise<AutomationResult>,
  onState: (state: AutomationResult['state']) => void,
  setErrorText: (text: string) => void,
  texts: { failed: string; unreachable: string }
): Promise<AutomationResult | null> {
  setErrorText('')
  try {
    const result = await operation()
    onState(result.state)
    if (result.ok) return result
    setErrorText(result.errore || texts.failed)
  } catch (error) {
    setErrorText(error instanceof Error ? error.message : texts.unreachable)
  }
  return null
}

/**
 * Saves the draft, unless something required is missing.
 *
 * @param draft - what is written
 * @param texts - words of the screen
 * @param setErrorText - where the error is written
 * @param ask - the call to the computer
 * @returns whether it was saved
 */
async function saveDraft(
  draft: Draft,
  texts: { missing: string },
  setErrorText: (text: string) => void,
  ask: (operation: () => Promise<AutomationResult>) => Promise<AutomationResult | null>
): Promise<boolean> {
  const monthly = draft.monthDay !== undefined
  if (!draft.nome.trim() || !draft.richiesta.trim() || !draft.ora || (!monthly && !draft.giorni.length)) {
    setErrorText(texts.missing)
    return false
  }
  // A monthly one does not read the weekdays, but the computer wants at least one.
  const sent = monthly && !draft.giorni.length ? { ...draft, giorni: [0, 1, 2, 3, 4, 5, 6] } : draft
  return Boolean(await ask(() => window.lume.salvaAutomazione(sent)))
}

/**
 * Runs the automation now and opens its chat. Saves first when the form has changed.
 *
 * @param input.readOnly whether the sheet can only be looked at
 * @param input.changed whether the draft differs from what is saved
 * @param input.save saves the draft
 * @param input.draft which one: the draft, or one of the list; null when there is none
 * @param input.ask the call to the computer
 * @param input.onOpenChat opens the chat of the trial
 * @param input.openSheet opens the sheet of one that has no chat
 * @param input.onStarted told only when it really started: refused, it still waits
 * @returns nothing
 */
async function tryDraft(input: {
  readOnly: boolean
  changed: boolean
  save: () => Promise<boolean>
  draft: { id: string } | null
  ask: (operation: () => Promise<AutomationResult>) => Promise<AutomationResult | null>
  onOpenChat: (chatId: string, state: AutomationResult['state']) => void
  openSheet: (id: string) => boolean
  onStarted?: () => void
}): Promise<void> {
  if (!input.draft) return
  // Try what is on screen: save first, if something changed.
  if (!input.readOnly && input.changed && !(await input.save())) return
  // The morning sheet and the diary are of the window: elsewhere the computer says where they open.
  if (input.openSheet(input.draft.id)) return input.onStarted?.()
  const result = await input.ask(() => window.lume.provaAutomazione(input.draft!.id))
  if (!result?.chatId) return
  input.onStarted?.()
  input.onOpenChat(result.chatId, result.state)
}
