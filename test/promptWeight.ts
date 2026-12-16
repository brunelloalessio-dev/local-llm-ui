// Not a test file: how much the model reads before the first word of a chat. Used by `npm run peso-prompt`
// and by the test that keeps the total under a ceiling (`test/promptWeight.test.ts`).
// Fake data only: a saved procedure and the trial's project (a policy and a spreadsheet), so that the
// tools for documents and sums are offered too.
import { trialSetup, type TrialSetup } from '../src/main/modelTrial'
import { replyTools } from '../src/main/reply/toolList'
import { savePrompt } from '../src/main/storage/prompts'
import { getSettings } from '../src/main/store'
import { tokensFrom } from '../src/shared/context'
import { TRIAL_PROCEDURE } from '../src/shared/toolTrial/cases'
import { dropTrialProject, saveTrialProject } from './trialProject'

/** Characters of a piece of the prompt and the tokens they are worth, by the app's own estimate. */
export type Weight = { name: string; chars: number; tokens: number }

/**
 * The weight of the instructions and of every tool offered in one kind of trial chat. `project` is a chat
 * typed in the window: Web on, Calendar and Reminders open, one procedure, one project with a policy and a
 * spreadsheet. `work` has Web off, a document already sent, and scripts and file changes allowed.
 *
 * @param setup - the chat to weigh
 * @returns the instructions, each tool (heaviest first) and the total
 */
export function promptWeight(setup: TrialSetup = 'project'): { system: Weight; tools: Weight[]; total: Weight } {
  savePrompt(TRIAL_PROCEDURE)
  saveTrialProject()
  const chat = trialSetup(getSettings(), 'peso', setup)
  const tools = replyTools(chat.live, chat.settings)
  dropTrialProject()
  const weigh = (name: string, chars: number): Weight => ({ name, chars, tokens: tokensFrom(chars) })
  const list = tools
    .map((tool) => weigh(tool.function.name, JSON.stringify(tool).length))
    .sort((a, b) => b.chars - a.chars)
  const sum = chat.system.length + list.reduce((total, tool) => total + tool.chars, 0)
  return { system: weigh('istruzioni', chat.system.length), tools: list, total: weigh('totale', sum) }
}
