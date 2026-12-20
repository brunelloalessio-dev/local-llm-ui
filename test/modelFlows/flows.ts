// The flows of `npm run prova-flussi`: a question, the exact tool the model calls, and what its final answer says.
// Pure data and judging, so `test/modelFlows.test.ts` can check the judges without any model.

/** One flow: the question, the tool expected first and a judge for the final answer. */
export type Flow = {
  /** Which manual trial it replaces (`piano/prove.md`). */
  trial: number
  question: string
  /** The tool the model should call first, or null when it must answer at once. */
  tool: string | null
  /** True when the final answer says the right thing. */
  says: (answer: string) => boolean
}

import { parseExpenses } from '../../src/shared/expenses'
import { TAX_DOCUMENTS, TAX_TOTAL_CENTS } from './taxDocuments'

/** Days from `today` to the next 25 December, as the exact tool counts them. */
export function daysToChristmas(today: Date): number {
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  let christmas = Date.UTC(today.getFullYear(), 11, 25)
  if (christmas < start) christmas = Date.UTC(today.getFullYear() + 1, 11, 25)
  return Math.round((christmas - start) / 86_400_000)
}

/** The answer denies the thing: «non valido», «non torna», «errato», «sbagliato». */
export const denies = (answer: string): boolean =>
  /non (è |risulta |sembra )?(valid|corrett|torna)|errat|sbagliat|invalid/i.test(answer)

/** The answer confirms it and does not deny it. */
export const confirms = (answer: string): boolean => /valid|corrett|torna|giust/i.test(answer) && !denies(answer)

/**
 * The flows, for a given day.
 *
 * @param today - the day «oggi» means
 * @returns the flows
 */
export function flowsFor(today: Date): Flow[] {
  const days = String(daysToChristmas(today))
  return [
    {
      trial: 60,
      question: 'Controlla questo IBAN: IT60X0542811101000000123456',
      tool: 'controlla_formato',
      says: confirms
    },
    {
      trial: 60,
      question: 'Controlla questo IBAN: IT60X0542811101000000123457',
      tool: 'controlla_formato',
      says: denies
    },
    {
      trial: 60,
      question: 'Il codice fiscale RSSMRA85T10A562S è scritto bene?',
      tool: 'controlla_formato',
      says: (answer) => /codice fiscale/i.test(answer) && (confirms(answer) || denies(answer))
    },
    {
      trial: 0,
      question: 'Quanti giorni mancano a Natale?',
      tool: 'calcola_data',
      says: (answer) => new RegExp(`(^|\\D)${days}(\\D|$)`).test(answer)
    },
    {
      trial: 0,
      question: `Raccogli le spese di questi documenti in una tabella per il 730.\n\n${TAX_DOCUMENTS}`,
      tool: null,
      says: (answer) => {
        const block = /```spese\s*([\s\S]*?)```/.exec(answer)
        const table = block ? parseExpenses(block[1]) : null
        return table?.totalCents === TAX_TOTAL_CENTS && table.rows.length >= 4
      }
    },
    {
      trial: 0,
      question: 'Quante miglia sono 100 km?',
      tool: 'converti',
      says: (answer) => /62[,.]1/.test(answer)
    }
  ]
}
