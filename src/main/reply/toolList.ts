// Which tools the model is offered in one reply. Kept apart so the tool trial (`test/toolTrial/`)
// offers exactly the list the app does.
import { externalService } from '../../shared/modelLocation'
import type { Settings } from '../../shared/types'
import { toolsFor, type ToolDef } from '../ollama'
import { DELEGATE_TOOLS } from './delegateCall'
import { TIMER_TOOLS } from './timerCall'
import { cardTools } from './turnSetup'
import { notesToolsFor } from './notesCall'
import { memorySearchToolsFor } from './memorySearchCall'
import { documentSearchToolsFor } from './documentSearchCall'
import { sheetToolsFor } from './sheetCall'
import { sheetDiffToolsFor } from './sheetDiffCall'
import { textDiffToolsFor } from './textDiffCall'
import { procedureToolsFor } from './procedureCall'
import { PLAN_TOOLS } from './planCall'
import { CHOICE_TOOLS, offersChoice } from './choiceCall'
import { LIST_TOOLS } from './listCall'
import { codingTools } from './codingTurn'
import { EXACT_TOOL_DEFS } from './exactTools'
import { ONLINE_TOOL_DEFS } from './onlineCall'
import type { Live } from './live'
import { withExample } from '../../shared/toolExamples'

/**
 * Every tool offered to the model in this reply, each with its example call (`shared/toolExamples.ts`).
 *
 * @param live - the reply
 * @param settings - the settings of the reply
 * @returns the definitions
 */
export function replyTools(live: Live, settings: Settings): ToolDef[] {
  return offeredTools(live, settings).map((tool) => ({
    ...tool,
    function: { ...tool.function, description: withExample(tool.function.name, tool.function.description) }
  }))
}

/**
 * The tools of this reply, as each file defines them.
 *
 * @param live - the reply
 * @param settings - the settings of the reply
 * @returns the definitions, without the examples
 */
function offeredTools(live: Live, settings: Settings): ToolDef[] {
  const stays = externalService(settings, live.request.model, live.status?.remoti) === null
  return [
    ...toolsFor(
      settings.maxResults,
      live.web,
      live.canPropose,
      live.calendar === null,
      live.events,
      live.reminders === null,
      process.platform === 'darwin' && live.events
    ),
    ...EXACT_TOOL_DEFS,
    // They go online: only with Web on, as the person chose for the search.
    ...(live.web ? ONLINE_TOOL_DEFS : []),
    ...live.external.map((offered) => offered.def),
    ...notesToolsFor(live.conversation),
    // It only reads files the person added to the project: automations of the project use it too.
    ...documentSearchToolsFor(live, settings),
    ...(live.coding ? [] : [...sheetToolsFor(live, settings), ...sheetDiffToolsFor(live), ...textDiffToolsFor(live)]),
    // The helper only reads the web: with Web off, or in a rewrite, there is nothing to hand over.
    ...(live.canPropose
      ? [
          ...PLAN_TOOLS,
          ...procedureToolsFor(live.conversation),
          ...memorySearchToolsFor(live.conversation, stays),
          ...TIMER_TOOLS,
          // The card adds only with a click, from any device: a list is not a file nor a program.
          ...(live.coding ? [] : LIST_TOOLS),
          ...(live.web ? DELEGATE_TOOLS : [])
        ]
      : []),
    ...cardTools(live),
    // Everywhere a chat message is answered: buttons, a default in automations, a list on Telegram.
    ...(offersChoice(live) ? CHOICE_TOOLS : []),
    ...codingTools(live)
  ]
}
