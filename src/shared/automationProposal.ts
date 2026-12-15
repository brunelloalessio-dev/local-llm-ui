/**
 * An automation the model proposes while talking with the user. It is only a proposal: nothing is
 * created until the user confirms it on the card under the answer.
 */
import { VALID_TIME } from './digest'
import { AUTOMATION_PROMPT_MAX, NAME_MAX } from './limits'
import { oneLine, trimmedText } from './validate'
import { isMonthDay, type MonthDay } from './monthDay'

/** The proposal as it is saved on the message and shown on the card. */
export type AutomationProposal = {
  nome: string
  richiesta: string
  /** HH:MM. */
  ora: string
  /** Days as in Date.getDay(): 0 is Sunday. */
  giorni: number[]
  /** Once a month on this day, instead of the weekdays. */
  monthDay?: MonthDay
  webSearch: boolean
}

/** The proposal and what was decided about it. */
export type ProposalOnMessage = {
  proposta: AutomationProposal
  /** `proposta` waits for an answer; `cambiata` was opened in the automations to be edited. */
  stato: 'proposta' | 'creata' | 'scartata' | 'cambiata'
}

/** The name of the tool the model calls. */
export const PROPOSAL_TOOL = 'proponi_automazione'

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]
/** First three letters of an Italian weekday, with its number. */
const DAY_WORDS: Record<string, number> = { dom: 0, lun: 1, mar: 2, mer: 3, gio: 4, ven: 5, sab: 6 }

/**
 * One day as the model may write it: a number from 0 to 6 or an Italian name.
 *
 * @param value Anything.
 * @returns The day, or null.
 */
function dayOf(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6) return value
  if (typeof value !== 'string') return null
  const word = value.trim().toLocaleLowerCase('it').slice(0, 3)
  return word in DAY_WORDS ? DAY_WORDS[word] : null
}

/** The named days of the month as the model writes them. */
const MONTH_WORDS: Record<string, MonthDay> = {
  ultimo: 'last',
  primo_lavorativo: 'firstWorkday',
  ultimo_lavorativo: 'lastWorkday'
}

/**
 * The day of the month as the model may write it: a number from 1 to 31 or one of `MONTH_WORDS`.
 *
 * @param value Anything.
 * @returns The day, or undefined when there is none or it is not valid.
 */
function monthDayOf(value: unknown): MonthDay | undefined {
  const asNumber = typeof value === 'string' && /^\d{1,2}$/.test(value.trim()) ? Number(value) : value
  if (isMonthDay(asNumber)) return asNumber
  return typeof value === 'string' ? MONTH_WORDS[value.trim().toLowerCase()] : undefined
}

/**
 * Reads what the model passed to the tool.
 *
 * @param args The arguments of the call, not trusted.
 * @returns The proposal, or the reason it cannot be used, which goes back to the model so it can fix it.
 * @example proposalFromArgs({ richiesta: 'Dimmi le notizie', ora: '8:30' }) // every day at 08:30
 */
export function proposalFromArgs(args: Record<string, unknown>): { proposta: AutomationProposal } | { errore: string } {
  const request = trimmedText(args.richiesta, AUTOMATION_PROMPT_MAX)
  if (!request) return { errore: 'Manca la richiesta da eseguire (campo richiesta).' }
  const match = /^(\d{1,2}):(\d{2})$/.exec(typeof args.ora === 'string' ? args.ora.trim() : '')
  const time = match ? `${match[1].padStart(2, '0')}:${match[2]}` : ''
  if (!VALID_TIME.test(time)) return { errore: 'L’ora deve essere nel formato HH:MM, per esempio 08:30.' }
  const asked = Array.isArray(args.giorni) ? args.giorni : []
  const days = ALL_DAYS.filter((day) => asked.some((item) => dayOf(item) === day))
  // No days named means every day, as in the sheet of the automations.
  const named = oneLine(args.nome, NAME_MAX)
  const monthDay = monthDayOf(args.giorno_del_mese)
  return {
    proposta: {
      nome: named || request.replace(/\s+/g, ' ').slice(0, NAME_MAX),
      richiesta: request,
      ora: time,
      giorni: days.length ? days : ALL_DAYS,
      ...(monthDay !== undefined ? { monthDay } : {}),
      webSearch: args.cerca_in_rete !== false
    }
  }
}
