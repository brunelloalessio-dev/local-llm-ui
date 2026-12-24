/**
 * The automations in the order they matter to who opens their sheet (proposal A of 24/12/2026): what waits for the
 * person, what will run by itself, what is over. Logic only.
 */
import { DIGEST_ID, MORNING_ID, shownName, type Automation, type AutomationTexts } from './automations'

/** The groups, in the order they are shown. */
export const AUTOMATION_GROUPS = ['waiting', 'running', 'finished'] as const
export type AutomationGroup = (typeof AUTOMATION_GROUPS)[number]

/**
 * Whether this is the morning digest as Fioca puts it there by itself, never switched on: it is one of the ready-made
 * ones, not one that is over.
 */
export const isUntouched = ({ id, attiva, esito, log }: Automation): boolean =>
  id === DIGEST_ID && !attiva && !esito && !log?.length

/**
 * Puts each automation in its group.
 *
 * @param automations - all of them, in their order
 * @param kept - the ids put out while the sheet is open: each stays where the eye is
 * @returns the automations of each group
 * @example groupedAutomations([{ ...digest, attiva: false }], new Set()).finished.length // 1
 */
export function groupedAutomations(
  automations: Automation[],
  kept: ReadonlySet<string>
): Record<AutomationGroup, Automation[]> {
  const of = ({ id, unseen, attiva }: Automation): AutomationGroup =>
    unseen ? 'waiting' : attiva || kept.has(id) ? 'running' : 'finished'
  return {
    waiting: automations.filter((one) => of(one) === 'waiting'),
    running: automations.filter((one) => of(one) === 'running'),
    finished: automations.filter((one) => of(one) === 'finished')
  }
}

/** Whether a chat holds the last run of an automation: opening an older one says nothing about what waits. */
export const wroteLast = ({ log }: Automation, chatId: string): boolean => log?.at(-1)?.chatId === chatId

/** How many automations wait to be looked at, for the number beside their entry. */
export const waitingCount = (automations: Automation[]): number => automations.filter(({ unseen }) => unseen).length

/** A run that did not make its answer and still waits: `at` is its time, in milliseconds. */
export type StoppedRun = { name: string; at: number; why: 'missed' | 'failed' }

/**
 * The runs missed or gone wrong that nobody has looked at yet, for the morning sheet. That sheet's own is left out:
 * whoever reads the list has it open.
 *
 * @param automations - all of them
 * @param texts - words of the language, for the name of the digest
 * @returns the last run of each, in the order of the automations
 */
export function stoppedRuns(automations: Automation[], texts: AutomationTexts): StoppedRun[] {
  return automations.flatMap((automation) => {
    const last = automation.log?.at(-1)
    if (!automation.unseen || automation.id === MORNING_ID || !last || !(last.missed || last.failed)) return []
    return [{ name: shownName(automation, texts), at: last.at, why: last.missed ? 'missed' : 'failed' } as const]
  })
}

/** What the button of one that waits does: the chat to open, or to run it again. */
export type AutomationNext = { chatId: string } | 'again'

/**
 * What there is to do with an automation that waits.
 *
 * @param automation - one of the group «waiting»
 * @param chats - the ids of the chats there are: one deleted has nothing to open
 * @returns the chat of its last run, or `again` when that run was missed or went wrong
 */
export function nextStep({ log }: Automation, chats: ReadonlySet<string>): AutomationNext {
  const last = log?.at(-1)
  return last?.chatId && !last.missed && !last.failed && chats.has(last.chatId) ? { chatId: last.chatId } : 'again'
}
