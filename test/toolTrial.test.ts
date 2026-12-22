import assert from 'node:assert/strict'
import { test } from 'node:test'
import { savePrompt } from '../src/main/storage/prompts'
import { getSettings } from '../src/main/store'
import { saveProjectDocuments } from '../src/main/projectDocuments'
import { startLive } from '../src/main/reply/live'
import { replyTools } from '../src/main/reply/toolList'
import type { PreparedTurn } from '../src/main/reply/prepare'
import type { ChatStart, Conversation } from '../src/shared/types'
import { trialSetup, type TrialSetup } from '../src/main/modelTrial'
import { TRIAL_CASES, TRIAL_PROCEDURE } from '../src/shared/toolTrial/cases'
import { dropTrialProject, saveTrialProject } from './trialProject'
import { grade, totals } from '../src/shared/toolTrial/grade'

const call = (name: string, args: unknown = {}) => ({ name, arguments: args })

test('the first tool offered in the list is right, the others acceptable', () => {
  const item = { question: 'meteo', expect: ['meteo', 'web_search'] }
  assert.equal(grade(item, call('web_search'), ['web_search']).outcome, 'right')
  assert.equal(grade(item, call('web_search'), ['web_search', 'meteo']).outcome, 'acceptable')
  assert.equal(grade(item, call('meteo'), ['web_search', 'meteo']).outcome, 'right')
  assert.equal(grade(item, null, ['web_search', 'meteo']).outcome, 'wrong')
})

test('answering without tools is right when nothing is expected', () => {
  const item = { question: 'ciao', expect: [null] }
  assert.equal(grade(item, null, ['calcola']).outcome, 'right')
  assert.equal(grade(item, call('calcola'), ['calcola']).outcome, 'wrong')
})

test('the arguments are checked only on a call', () => {
  const item = { question: 'x', expect: ['converti'], args: /26[.,]2/ }
  assert.equal(grade(item, call('converti', { valore: 26.2 }), ['converti']).argsOk, true)
  assert.equal(grade(item, call('converti', { valore: 2 }), ['converti']).argsOk, false)
  assert.equal(grade(item, null, ['converti']).argsOk, null)
  const count = totals([grade(item, call('converti', { valore: 2 }), ['converti']), grade(item, null, ['converti'])])
  assert.deepEqual(count, { right: 1, acceptable: 0, wrong: 1, badArgs: 1 })
})

/** Tools only a Mac offers, because the Reminders app is only there: GitHub runs this on Linux and Windows too. */
/**
 * Tools no question expects. `passo_fatto` only continues a plan; `scrivi_piano` has the opposite checks:
 * two long but one-step requests (a mail, a greeting) that must be answered without it.
 */
const NOT_ASKED = ['passo_fatto', 'scrivi_piano']

/** Offered only with two spreadsheets attached to the chat, which the trial chats do not have. */
const NEEDS_FILES = ['confronta_fogli', 'confronta_testi', 'lavora_pdf']

const ELSEWHERE_MISSING = process.platform === 'darwin' ? [] : ['proponi_promemoria']

test('every right answer of the trial is a tool the app offers, in the chat the question is asked in', () => {
  savePrompt(TRIAL_PROCEDURE)
  saveTrialProject()
  const offered = (setup: TrialSetup) => {
    const chat = trialSetup(getSettings(), 'qwen3.5:9b', setup)
    return replyTools(chat.live, chat.settings).map((tool) => tool.function.name)
  }
  const lists = { chat: offered('chat'), project: offered('project'), work: offered('work') }
  for (const item of TRIAL_CASES) {
    for (const name of item.expect) {
      const names = lists[item.setup ?? 'chat']
      if (name !== null && !ELSEWHERE_MISSING.includes(name)) assert.ok(names.includes(name), `${name} is not offered`)
    }
  }
  // The trial covers every tool the app offers in the chats above, but the ones that exist only for a
  // coding chat or an outside program.
  const covered = new Set(TRIAL_CASES.flatMap((item) => item.expect))
  const every = new Set(Object.values(lists).flat())
  for (const name of every)
    if (!ELSEWHERE_MISSING.includes(name))
      assert.ok(covered.has(name) || NOT_ASKED.includes(name), `${name} has no question`)
  // 30 questions, plus one for each family of exact operations added on 17/12/2026 (numbers in letters, text
  // counts, tax codes, time zones, spans of hours, loans: 36), plus ten for what the trial did not cover: the
  // eight tools that were never asked about (the IBAN check among them) and two plain requests that must not
  // call a tool, plus three for the question with buttons (two to ask, one not to) and one for the list to
  // tick. On 20/12/2026 one more for dates said in words (calcola_data «interpreta») one for statistics in calcola, one for sums by group, one for the new tool «risolvi» and one for phone numbers. The ceiling only ever grows
  // with a tool or a family, never to make room.
  assert.ok(TRIAL_CASES.length >= 20 && TRIAL_CASES.length <= 55)
  assert.ok(TRIAL_CASES.filter((item) => item.quick).length <= 13)
  // Weather, rates and Wikipedia go online: with Web off they are not offered.
  for (const name of ['meteo', 'cambio_valuta', 'wikipedia', 'web_search']) assert.ok(!lists.work.includes(name))
  // Scripts and file changes need Web off and the permission: a chat with Web on does not offer them.
  assert.ok(!lists.project.includes('esegui_codice') && lists.work.includes('esegui_codice'))
  assert.ok(lists.work.includes('proponi_modifiche') && lists.work.includes('schede_di_studio'))
  dropTrialProject()
})

test('each example names a real tool, never repeats a question of the trial, and ends its description', async () => {
  const { TOOL_EXAMPLES, withExample } = await import('../src/shared/toolExamples')
  const request = { mode: 'chat', webSearch: true, model: 'm' } as ChatStart
  // In a project with a document, sent from the window: the document search is offered too.
  // A spreadsheet among them, so the exact sums are offered as well.
  saveProjectDocuments('esempi', [
    { id: 'd', name: 'Polizza.pdf', text: 'Franchigia 250 euro', addedAt: 1 },
    { id: 's', name: 'Spese.csv', text: 'Voce;Importo\nGasolio;80', addedAt: 1 }
  ])
  const conversation = { id: 't2', messages: [], transcript: [], quadernoId: 'esempi' } as unknown as Conversation
  const prepared = {
    draft: { traces: [] },
    turn: { role: 'user', content: '' },
    tools: true
  } as unknown as PreparedTurn
  const live = startLive(() => undefined, request, new AbortController(), conversation, prepared)
  const tools = replyTools({ ...live, calendar: null, reminders: null, events: true }, getSettings())
  // From another device with Web on no card can ask first: the documents stay closed.
  const fromPhone = startLive(() => undefined, request, new AbortController(), conversation, {
    ...prepared,
    tools: false
  } as unknown as PreparedTurn)
  const phoneNames = replyTools({ ...fromPhone, calendar: null, reminders: null }, getSettings()).map(
    (tool) => tool.function.name
  )
  assert.ok(!phoneNames.includes('cerca_documenti'))
  assert.ok(phoneNames.length > 0)
  saveProjectDocuments('esempi', [])
  // The revision, file and script tools exist only in the chat with Web off that the trial calls `work`.
  const work = trialSetup(getSettings(), 'm', 'work')
  const names = [...tools, ...replyTools(work.live, work.settings)].map((tool) => tool.function.name)
  for (const [name, example] of Object.entries(TOOL_EXAMPLES)) {
    if (!ELSEWHERE_MISSING.includes(name) && !NEEDS_FILES.includes(name))
      assert.ok(names.includes(name), `${name} is not offered`)
    for (const item of TRIAL_CASES) assert.ok(!example.includes(item.question), `${name} repeats «${item.question}»`)
    // A call written as `meteo({…})` is copied by the model into a tool named «meteo(», which Ollama refuses.
    assert.ok(!/[a-z_]\s*\(\s*\{/.test(example), `${name} writes its call with brackets`)
  }
  const sums = tools.find((tool) => tool.function.name === 'calcola')
  assert.match(sums?.function.description ?? '', /Esempio: «Sconto del 30%.*chiama calcola con \{/)
  assert.equal(withExample('nessuno', 'Testo.'), 'Testo.')
})

test('the revision and study tools stay offered after a document, so the tool list only grows in a chat', async () => {
  const { cardsOffered, cardTools } = await import('../src/main/reply/turnSetup')
  const { runRevisionCall } = await import('../src/main/reply/revisionCall')
  const { runStudyCall } = await import('../src/main/reply/studyCall')
  const request = { mode: 'chat', webSearch: false, model: 'm' } as ChatStart
  const prepared = { draft: { traces: [] }, turn: { role: 'user', content: '' } } as unknown as PreparedTurn
  const document = { nome: 'Appunti.txt', testo: 'Il testo degli appunti, abbastanza lungo da studiare.' }
  const offered = (messages: unknown[]) => {
    const conversation = { id: 't3', messages, transcript: [] } as unknown as Conversation
    const live = startLive(() => undefined, request, new AbortController(), conversation, prepared)
    live.cards = cardsOffered(live, getSettings(), { remoti: [] } as never)
    return cardTools(live).map((tool) => tool.function.name)
  }
  const first = [{ role: 'user', content: 'Studiamo questo', documento: document }]
  const second = [...first, { role: 'assistant', content: 'Ecco' }, { role: 'user', content: 'Grazie, e ora?' }]
  const before = offered(first)
  assert.ok(before.length >= 2)
  const after = offered(second)
  for (const name of before) assert.ok(after.includes(name), `${name} disappeared at the second turn`)
  // Called when the last message has nothing new, the tools say so and draw no card.
  const conversation = { id: 't4', messages: second, transcript: [] } as unknown as Conversation
  const draft = {} as never as { revision?: unknown; studyCards?: unknown }
  const context = { conversation, draft: draft as never }
  const call = (name: string) => ({ function: { name, arguments: {} } }) as never
  runStudyCall(call('schede_di_studio'), context)
  runRevisionCall(call('proponi_revisione'), context)
  assert.equal(draft.studyCards, undefined)
  assert.equal(draft.revision, undefined)
  assert.match(conversation.transcript.map((line) => line.content).join(' '), /non c’è un documento nuovo/)
  assert.match(conversation.transcript.map((line) => line.content).join(' '), /non c’è un testo nuovo/)
})
