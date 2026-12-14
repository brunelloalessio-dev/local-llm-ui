/**
 * Tool calls that a small model wrote as text instead of calling the tool: a JSON object in the
 * answer, bare, in a ```json block or between `<tool_call>` tags. Read only when the whole answer is
 * made of such calls to tools that were offered, so an answer that explains JSON is never taken for one.
 * Logic only, with no Electron and no DOM.
 */
import type { OllamaToolCall } from './types'
import { isObject } from './validate'

/** Most calls read from one answer, like a round of real calls. */
const MOST_CALLS = 4

/**
 * The arguments of a call, written as an object or as JSON text.
 *
 * @param value - what the model wrote for the arguments
 * @returns the object, or null
 */
function argumentsOf(value: unknown): Record<string, unknown> | null {
  if (value === undefined) return {}
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value)
      return isObject(parsed) && !Array.isArray(parsed) ? parsed : null
    } catch {
      return null
    }
  }
  return isObject(value) && !Array.isArray(value) ? value : null
}

/**
 * One call from a parsed object: `{name, arguments}`, `{name, parameters}` or `{function: {…}}`.
 *
 * @param value - the parsed object
 * @param names - the tools offered in this reply
 * @returns the call, or null when it is not a call to an offered tool
 */
function callOf(value: unknown, names: Set<string>): OllamaToolCall | null {
  if (!isObject(value)) return null
  const inner = isObject(value.function) ? value.function : value
  const name = typeof inner.name === 'string' ? inner.name.trim() : ''
  if (!names.has(name)) return null
  const args = argumentsOf(inner.arguments ?? inner.parameters)
  return args ? { function: { name, arguments: args } } : null
}

/**
 * The pieces of JSON in the answer, once fences and tags are taken away.
 *
 * @param content - the answer of the round
 * @returns the texts to parse, or null when something else is written around them
 */
function jsonPieces(content: string): string[] | null {
  const pieces: string[] = []
  const rest = content
    .replace(/```(?:json|tool_call)?\s*([\s\S]*?)```/gi, (_, inside: string) => {
      pieces.push(inside)
      return ''
    })
    .replace(/<tool_call>([\s\S]*?)<\/tool_call>/gi, (_, inside: string) => {
      pieces.push(inside)
      return ''
    })
    .trim()
  if (rest) {
    // A bare object or list is fine only when it is all there is.
    if (pieces.length || !/^[[{][\s\S]*[\]}]$/.test(rest)) return null
    pieces.push(rest)
  }
  return pieces.length ? pieces : null
}

/**
 * Reads the calls a model wrote as text.
 *
 * @param content - the answer of the round
 * @param offered - the names of the tools offered in this reply
 * @returns the calls, or null when the answer is not only calls to those tools
 * @example toolCallsFromText('{"name":"calcola","arguments":{"espressione":"2+2"}}', ['calcola'])
 */
export function toolCallsFromText(content: string, offered: string[]): OllamaToolCall[] | null {
  const text = content.trim()
  if (!text || text.length > 20_000) return null
  const pieces = jsonPieces(text)
  if (!pieces) return null
  const names = new Set(offered)
  const calls: OllamaToolCall[] = []
  for (const piece of pieces) {
    let parsed: unknown
    try {
      parsed = JSON.parse(piece.trim())
    } catch {
      return null
    }
    for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
      const call = callOf(item, names)
      if (!call) return null
      calls.push(call)
    }
  }
  return calls.length && calls.length <= MOST_CALLS ? calls : null
}
