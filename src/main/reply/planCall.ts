// The two tools of the plan: the model writes the steps, then ticks them one at a time.
// They only draw a list above the answer: nothing is run and nothing is asked.
import { LINGUE, TESTI } from '../../shared/lingue/index'
import { PLAN_FIRST_NOTE, PLAN_RUN_NOTE, PROCEDURE_PLAN_NOTE, planResumeNote } from '../prompts'
import { PROCEDURE_TOOL } from '../../shared/procedureChoice'
import { procedureSteps } from '../../shared/procedureSteps'
import { getPrompts } from '../store'
import { doneCount, planSteps, type ReplyPlan } from '../../shared/plan'
import type { ChatStart, Conversation, OllamaMessage, OllamaToolCall, Settings, UiMessage } from '../../shared/types'
import type { ToolDef } from '../ollama'
import type { Emit } from './running'

const PLAN_TOOL = 'scrivi_piano'
const STEP_TOOL = 'passo_fatto'

/** The functions offered together with the other tools of a chat. */
export const PLAN_TOOLS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: PLAN_TOOL,
      description:
        'Per una richiesta in più passi: scrive l’elenco dei passi, che la persona vede spuntare. Chiamalo per primo, insieme allo strumento del primo passo.',
      parameters: {
        type: 'object',
        properties: {
          passi: {
            type: 'array',
            items: { type: 'string' },
            description: 'I passi, brevi, nella lingua della richiesta.'
          }
        },
        required: ['passi']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: STEP_TOOL,
      description: 'Spunta un passo del piano appena finito. Chiamalo insieme allo strumento del passo dopo.',
      parameters: {
        type: 'object',
        properties: { numero: { type: 'integer', description: 'Il numero del passo finito, da 1.' } },
        required: ['numero']
      }
    }
  }
]

/** Whether a call is one of the two plan tools. */
export const isPlanCall = (call: OllamaToolCall): boolean =>
  call.function.name === PLAN_TOOL || call.function.name === STEP_TOOL

/**
 * Whether the plan shown is that of a procedure, chosen by the person or opened by the model.
 * ! Its steps are the person's own words: gemma4 rewrites them shorter, and a step was lost (22/12/2026).
 *
 * @param conversation - the chat
 * @param draft - the answer being written
 * @returns true when the model must not write the plan again
 */
const followsProcedure = (conversation: Conversation, draft: UiMessage): boolean =>
  Boolean(draft.traces?.some((trace) => trace.name === PROCEDURE_TOOL)) ||
  Boolean([...conversation.messages].reverse().find((message) => message.role === 'user')?.procedure)

/**
 * Writes or ticks the plan of the answer being written, and tells the screen.
 *
 * @param call - one of the two plan tools
 * @param context - the reply: where to send events, the chat and its answer
 * @returns true, so that the caller goes on with the next call
 */
export function runPlanCall(
  call: OllamaToolCall,
  context: { emit: Emit; conversation: Conversation; draft: UiMessage }
): true {
  const { emit, conversation, draft } = context
  const args = call.function.arguments || {}
  let plan: ReplyPlan | undefined = draft.plan
  let answer = 'Non c’è ancora un piano.'
  if (call.function.name === PLAN_TOOL && plan && followsProcedure(conversation, draft)) {
    answer = 'I passi della procedura sono già il piano: segui quelli e spuntali con passo_fatto.'
  } else if (call.function.name === PLAN_TOOL) {
    const steps = planSteps(args.passi)
    if (steps) plan = { steps, done: doneCount(draft.plan?.done, steps.length) }
    answer = steps ? 'Piano mostrato. Vai avanti con il primo passo.' : 'Un piano serve solo con almeno due passi.'
  } else if (plan) {
    plan = { steps: plan.steps, done: Math.max(plan.done, doneCount(args.numero, plan.steps.length)) }
    answer = 'Passo spuntato. Vai avanti.'
  }
  if (plan && plan !== draft.plan) {
    draft.plan = plan
    emit({ type: 'plan', conversationId: conversation.id, messageId: draft.id, plan })
  }
  conversation.transcript.push({ role: 'tool', tool_name: call.function.name, content: answer })
  return true
}

/**
 * What a reply does about the plan: write it and wait (`ask`), carry out the one just accepted
 * (`run`), take up the unfinished plan of an answer cut short (`resume`, after «Continua»), or
 * nothing in particular.
 *
 * @param conversation - the chat, already holding the new answer
 * @param draft - that answer
 * @param planFirst - the switch is on and this reply may use it
 * @param text - the new message: only «Vai», in any language, starts an accepted plan
 * @param steps - the numbered steps of the procedure chosen with this message, if it has them
 */
function planStage(
  conversation: Conversation,
  draft: UiMessage,
  planFirst: boolean,
  text: string,
  steps: string[] | null
): 'ask' | 'run' | 'resume' | 'procedure' | null {
  const before = conversation.messages.slice(
    0,
    conversation.messages.findIndex((item) => item.id === draft.id)
  )
  const previous = before.reverse().find((item) => item.role === 'assistant')
  const go = LINGUE.some((language) => text.trim() === TESTI[language].chat.planGo)
  if (go && previous?.plan?.state === 'accepted') {
    draft.plan = { steps: previous.plan.steps, done: 0 }
    return 'run'
  }
  const carryOn = LINGUE.some((language) => text.trim() === TESTI[language].chat.carryOn)
  const unfinished = previous?.plan
  if (carryOn && previous?.paused && unfinished && (!unfinished.state || unfinished.state === 'accepted')) {
    draft.plan = { steps: unfinished.steps, done: unfinished.done }
    return 'resume'
  }
  if (planFirst) return 'ask'
  // The procedure already says the steps: the screen shows them without asking the model to write them.
  if (steps) {
    draft.plan = { steps, done: 0 }
    return 'procedure'
  }
  return null
}

/** The parts of the reply being written that the plan reads and changes. */
type PlanReply = {
  emit: Emit
  request: ChatStart
  conversation: Conversation
  draft: UiMessage
  settings: Settings | null
  userTurn: OllamaMessage
  canPropose: boolean
  planOnly: boolean
}

/**
 * Tells the model whether to write the plan and wait, carry out the accepted one, or take up an
 * unfinished one.
 *
 * @param live - the reply, with settings known and long documents already read
 */
export function preparePlan(live: PlanReply): void {
  if (!live.canPropose || live.request.rewrite) return
  const { conversation, draft } = live
  const planFirst = Boolean(live.settings?.planFirst) && !live.request.unattended
  const chosen = getPrompts().find((item) => item.procedure && item.id === live.request.procedureId)
  const stage = planStage(
    conversation,
    draft,
    planFirst,
    live.request.text,
    chosen ? procedureSteps(chosen.testo) : null
  )
  if (!stage) return
  live.planOnly = stage === 'ask'
  const note =
    stage === 'resume' && draft.plan
      ? planResumeNote(draft.plan.steps, draft.plan.done)
      : stage === 'procedure'
        ? PROCEDURE_PLAN_NOTE
        : live.planOnly
          ? PLAN_FIRST_NOTE
          : PLAN_RUN_NOTE
  live.userTurn.content += `\n\n${note}`
  if (draft.plan) live.emit({ type: 'plan', conversationId: conversation.id, messageId: draft.id, plan: draft.plan })
}

/**
 * Turns the plan just written into one waiting for a yes, and closes the model's turn on it.
 *
 * @param conversation - the chat
 * @param draft - the answer holding the plan
 */
export function holdPlan(conversation: Conversation, draft: UiMessage): void {
  if (!draft.plan) return
  draft.plan = { steps: draft.plan.steps, done: 0, state: 'proposed' }
  conversation.transcript.push({ role: 'assistant', content: 'Piano scritto: aspetto il tuo sì.' })
}

/** The answer is complete: every step of its plan counts as done. */
export function finishPlan(draft: UiMessage): void {
  if (draft.plan) draft.plan = { ...draft.plan, done: draft.plan.steps.length }
}
