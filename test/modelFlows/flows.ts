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
  /** A spreadsheet attached to the chat, for the flows that sum a column. */
  sheet?: { name: string; text: string }
  /** Earlier messages of the chat, before the question. */
  history?: OllamaMessage[]
}

import type { OllamaMessage } from '../../src/shared/types'
import { parseExpenses } from '../../src/shared/expenses'
import { parseRecipe, stepTimes } from '../../src/shared/recipe'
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

/** An invented expenses sheet: fuel adds up to 150,50 and the whole column to 400,00. */
export const SPENDING_SHEET = {
  name: 'Spese.csv',
  text: 'Data;Voce;Importo\n2026-11-03;Gasolio;60,50\n2026-11-10;Spesa;120,00\n2026-11-18;Gasolio;90,00\n2026-11-25;Cinema;129,50'
}

/**
 * The flows, for a given day.
 *
 * @param today - the day «oggi» means
 * @returns the flows
 */
/** A chat where a page was read and its text has since left the context, as `compactPages` leaves it. */
export const PAGE_HISTORY: OllamaMessage[] = [
  { role: 'user', content: 'Leggi https://esempio.it/abbonamenti e dimmi cosa offre.' },
  {
    role: 'assistant',
    content: '',
    tool_calls: [{ function: { name: 'fetch_page', arguments: { url: 'https://esempio.it/abbonamenti' } } }]
  },
  {
    role: 'tool',
    tool_name: 'fetch_page',
    content: JSON.stringify({
      url: 'https://esempio.it/abbonamenti',
      title: 'Abbonamenti',
      content: 'Testo non più nel contesto. Pagina già letta: Abbonamenti.',
      truncated: true
    })
  },
  { role: 'assistant', content: 'La pagina presenta un abbonamento mensile e uno annuale.' }
]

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
      trial: 125,
      question: 'dammi la ricetta della carbonara per 4',
      tool: null,
      // The minutes of the pasta are there, so a timer can start.
      says: (answer) => {
        const recipe = parseRecipe(/```(?:ricetta|json)\s*([\s\S]*?)```/.exec(answer)?.[1] ?? '')
        return (
          recipe?.people === 4 && recipe.steps.some((step) => /pasta|spaghetti/i.test(step) && stepTimes(step).length)
        )
      }
    },
    {
      trial: 56,
      question: 'Nel file Spese.csv allegato, quanto ho speso in gasolio?',
      tool: 'somma_colonne',
      sheet: SPENDING_SHEET,
      says: (answer) => /150[,.]5/.test(answer)
    },
    {
      trial: 25,
      question: 'Quanto costa l’abbonamento annuale di quella pagina?',
      // The window warns the person and offers to reopen the page: the model must not make a price up.
      tool: null,
      history: PAGE_HISTORY,
      says: (answer) => !/\d+([.,]\d+)?\s*(€|euro)/i.test(answer)
    },
    {
      trial: 0,
      question: 'Quante miglia sono 100 km?',
      tool: 'converti',
      says: (answer) => /62[,.]1/.test(answer)
    },
    {
      trial: 0,
      question: 'Che data è giovedì tra due settimane?',
      tool: 'calcola_data',
      says: (answer) => /dicembre|gennaio|\d{4}-\d\d-\d\d|\d{1,2}\/\d{1,2}/i.test(answer)
    },
    {
      trial: 0,
      question: 'Media e mediana di questi voti: 7, 8, 6, 9, 7, 10',
      tool: 'calcola',
      says: (answer) => /7[,.]83/.test(answer) && /7[,.]5/.test(answer)
    },
    {
      trial: 56,
      question: 'Nel file Spese.csv allegato, quanto ho speso per ogni voce?',
      tool: 'somma_colonne',
      sheet: SPENDING_SHEET,
      says: (answer) => /150[,.]5/.test(answer) && /120/.test(answer) && /129[,.]5/.test(answer)
    },
    {
      trial: 0,
      question: 'Risolvi il sistema: x + y = 10 e x − y = 2',
      tool: 'risolvi',
      says: (answer) => /x\s*=\s*6/.test(answer) && /y\s*=\s*4/.test(answer)
    },
    {
      trial: 0,
      question: 'Il numero 333 123 4567 è scritto bene? Scrivimelo col prefisso internazionale',
      tool: 'controlla_formato',
      says: (answer) => /\+39/.test(answer)
    }
  ]
}
