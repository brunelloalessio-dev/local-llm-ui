// Not a test file: the flow trial. For each flow it asks a real model, runs the exact tool it calls with the
// program's own code, hands the result back and judges the final answer. No window, nothing is saved.
// ! It turns the model on: ask before running it. `npm run prova-flussi -- <model> [--out file.json] [--solo <words of the question>]`
import { writeFileSync } from 'node:fs'
import { unloadModel } from '../../src/main/ollama'
import { chatBody } from '../../src/main/ollamaStream'
import { getSettings } from '../../src/main/store'
import { replyTools } from '../../src/main/reply/toolList'
import { runExactTool, isExactTool } from '../../src/main/reply/exactTools'
import { runSheetCall, isSheetCall } from '../../src/main/reply/sheetCall'
import { trialLive, trialSystem } from '../../src/main/modelTrial'
import { timeNow } from '../../src/main/prompts'
import { calculate } from '../../src/shared/calculator'
import { toolCallsFromText } from '../../src/shared/toolCallText'
import type { OllamaMessage, Settings } from '../../src/shared/types'
import { flowsFor, type Flow } from './flows'

type Reply = { message?: { content?: string; tool_calls?: { function: { name: string; arguments: unknown } }[] } }

/** Sends one request and returns the model's message. */
async function ask(settings: Settings, body: Record<string, unknown>): Promise<Reply['message']> {
  const response = await fetch(`${settings.ollamaUrl.replace(/\/+$/, '')}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, stream: false }),
    signal: AbortSignal.timeout(180_000)
  })
  if (!response.ok) throw new Error(`Ollama: ${response.status} ${await response.text()}`)
  return ((await response.json()) as Reply).message
}

/**
 * Runs one flow: question, first tool, the program's answer, the final words.
 *
 * @param settings - the server settings
 * @param model - the model
 * @param flow - what to ask and judge
 * @returns whether the tool was the expected one, the final answer and whether it says the right thing
 */
async function runFlow(settings: Settings, model: string, flow: Flow) {
  const live = trialLive(model)
  if (flow.sheet)
    live.conversation.messages = [
      { role: 'user', content: '', documento: { nome: flow.sheet.name, testo: flow.sheet.text } }
    ] as never
  const tools = replyTools(live, settings)
  const system = trialSystem(settings)
  // The time goes at the end of the message, as the app writes it: without it the model guesses the year.
  const user: OllamaMessage = { role: 'user', content: flow.question, ora: timeNow() }
  const messages: OllamaMessage[] = [...(flow.history ?? []), user]
  const names = tools.map((tool) => tool.function.name)
  let firstTool: string | null = null
  // The model may call a tool more than once (a date, then a count): a few rounds, as the app allows.
  for (let round = 0; round < 4; round += 1) {
    const reply = await ask(settings, chatBody(settings, model, system, messages, tools))
    const calls = reply?.tool_calls?.length ? reply.tool_calls : (toolCallsFromText(reply?.content ?? '', names) ?? [])
    const call = calls[0]
    if (process.env.FLOW_DEBUG)
      console.log('  ·', call ? JSON.stringify(call.function) : (reply?.content ?? '').slice(0, 200))
    if (!call) {
      const answer = reply?.content ?? ''
      return { tool: firstTool, answer, ok: firstTool === flow.tool && flow.says(answer) }
    }
    firstTool ??= call.function.name
    if (isSheetCall(call as never)) {
      // The sheet tool writes its answer into the transcript of the reply: take it from there.
      await runSheetCall(live, call as never, settings)
      const answered = live.conversation.transcript.at(-1)
      messages.push(
        {
          role: 'assistant',
          content: '',
          tool_calls: [
            {
              function: {
                name: call.function.name,
                arguments: (call.function.arguments ?? {}) as Record<string, unknown>
              }
            }
          ]
        },
        { role: 'tool', content: answered?.content ?? '', tool_name: call.function.name }
      )
      continue
    }
    const isCalculator = call.function.name === 'calcola'
    if (!isCalculator && !isExactTool(call.function.name)) return { tool: firstTool, answer: '', ok: false }
    const args = (call.function.arguments ?? {}) as Record<string, unknown>
    // The calculator is not an «exact tool» of the app (it has its own call), so it is run here by hand.
    const risposta = isCalculator
      ? JSON.stringify(calculate(args.espressione))
      : runExactTool(call.function.name, args).risposta
    messages.push(
      { role: 'assistant', content: '', tool_calls: [{ function: { name: call.function.name, arguments: args } }] },
      { role: 'tool', content: risposta, tool_name: call.function.name }
    )
  }
  return { tool: firstTool, answer: '', ok: false }
}

/** Runs every flow, prints the table and frees the model. */
async function main(): Promise<void> {
  const [model = 'gemma4:26b-a4b-it-qat', ...rest] = process.argv.slice(2)
  const outAt = rest.indexOf('--out')
  const settings = { ...getSettings(), ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
  const only = rest.indexOf('--solo')
  const flows = flowsFor(new Date()).filter((flow) => only < 0 || flow.question.includes(rest[only + 1]))
  console.log(`Prova dei flussi con ${model}, ${flows.length} domande\n`)
  console.log('| Prova | Domanda | Strumento | Esito | Risposta |\n| --- | --- | --- | --- | --- |')
  const results = []
  for (const flow of flows) {
    const result = await runFlow(settings, model, flow).catch((error: unknown) => ({
      tool: null,
      answer: String(error instanceof Error ? error.message : error).slice(0, 120),
      ok: false
    }))
    results.push({ ...flow, ...result, says: undefined })
    console.log(
      `| ${flow.trial} | ${flow.question.slice(0, 50).replace(/\s+/g, ' ')} | ${result.tool ?? '—'} | ${result.ok ? 'giusto' : 'SBAGLIATO'} | ${result.answer.replace(/\s+/g, ' ').slice(0, 90)} |`
    )
  }
  console.log(`\nGiusti ${results.filter((item) => item.ok).length} su ${results.length}.`)
  if (outAt >= 0) writeFileSync(rest[outAt + 1], JSON.stringify({ model, results }, null, 2))
  await unloadModel(settings, model).catch(() => undefined)
}

await main()
