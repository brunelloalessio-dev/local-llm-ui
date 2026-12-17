// Not a test file: how much the model reads before the first word of a chat. Used by `npm run peso-prompt`
// and by the test that keeps the total under a ceiling (`test/promptWeight.test.ts`).
// Fake data only: a saved procedure and a project with a PDF and a spreadsheet, so that the tools for documents and sums are offered too.
import { saveProjectDocuments } from '../src/main/projectDocuments'
import { trialLive, trialSystem } from '../src/main/modelTrial'
import { replyTools } from '../src/main/reply/toolList'
import { savePrompt } from '../src/main/storage/prompts'
import { getSettings } from '../src/main/store'
import { tokensFrom } from '../src/shared/context'
import { TRIAL_PROCEDURE } from '../src/shared/toolTrial/cases'

/** The project the weight is measured in. */
const PROJECT = 'peso-prompt'

/** Characters of a piece of the prompt and the tokens they are worth, by the app's own estimate. */
export type Weight = { name: string; chars: number; tokens: number }

/**
 * The weight of the instructions and of every tool offered in a chat as typed in the window:
 * Web on, Calendar and Reminders open, one procedure, one project with a PDF and a spreadsheet.
 *
 * @returns the instructions, each tool (heaviest first) and the total
 */
export function promptWeight(): { system: Weight; tools: Weight[]; total: Weight } {
  savePrompt(TRIAL_PROCEDURE)
  saveProjectDocuments(PROJECT, [
    { id: 'd', name: 'Polizza.pdf', text: 'Franchigia 250 euro', addedAt: 1 },
    { id: 's', name: 'Spese.csv', text: 'Voce;Importo\nGasolio;80', addedAt: 1 }
  ])
  const settings = getSettings()
  const system = trialSystem(settings)
  const tools = replyTools(trialLive('peso', PROJECT), settings)
  saveProjectDocuments(PROJECT, [])
  const weigh = (name: string, chars: number): Weight => ({ name, chars, tokens: tokensFrom(chars) })
  const list = tools
    .map((tool) => weigh(tool.function.name, JSON.stringify(tool).length))
    .sort((a, b) => b.chars - a.chars)
  const sum = system.length + list.reduce((total, tool) => total + tool.chars, 0)
  return { system: weigh('istruzioni', system.length), tools: list, total: weigh('totale', sum) }
}
