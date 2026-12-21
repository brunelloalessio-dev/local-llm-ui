import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toolCallsFromText } from '../src/shared/toolCallText'

const offered = ['calcola', 'web_search']

test('a bare call is read', () => {
  assert.deepEqual(toolCallsFromText('{"name":"calcola","arguments":{"espressione":"2+2"}}', offered), [
    { function: { name: 'calcola', arguments: { espressione: '2+2' } } }
  ])
})

test('a call in a json block, with parameters or arguments as text', () => {
  const text = '```json\n{"name": "web_search", "parameters": {"query": "meteo"}}\n```'
  assert.deepEqual(toolCallsFromText(text, offered)?.[0].function, {
    name: 'web_search',
    arguments: { query: 'meteo' }
  })
  const asText = '{"name":"calcola","arguments":"{\\"espressione\\":\\"1+1\\"}"}'
  assert.deepEqual(toolCallsFromText(asText, offered)?.[0].function.arguments, { espressione: '1+1' })
})

test('calls between tool_call tags and in a list', () => {
  const text =
    '<tool_call>{"name":"calcola","arguments":{"espressione":"1"}}</tool_call>\n<tool_call>{"function":{"name":"web_search","arguments":{"query":"x"}}}</tool_call>'
  assert.equal(toolCallsFromText(text, offered)?.length, 2)
  const list = '[{"name":"calcola","arguments":{}},{"name":"calcola","arguments":{}}]'
  assert.equal(toolCallsFromText(list, offered)?.length, 2)
})

test('an answer with words around the JSON is not a call', () => {
  assert.equal(toolCallsFromText('Ecco un esempio:\n```json\n{"name":"calcola","arguments":{}}\n```', offered), null)
})

test('a tool that was not offered, or a plain object, is not a call', () => {
  assert.equal(toolCallsFromText('{"name":"cancella_tutto","arguments":{}}', offered), null)
  assert.equal(toolCallsFromText('{"città":"Roma"}', offered), null)
  assert.equal(toolCallsFromText('```json\n{rotto\n```', offered), null)
  assert.equal(toolCallsFromText('', offered), null)
})

test('a block named after the tool, with only its arguments inside, is a call', () => {
  const offered = ['confronta_fogli', 'calcola']
  const written = '```confronta_fogli {"prima": "a.xlsx", "dopo": "b.xlsx"}```'
  const call = { function: { name: 'confronta_fogli', arguments: { prima: 'a.xlsx', dopo: 'b.xlsx' } } }
  assert.deepEqual(toolCallsFromText(written, offered), [call])
  assert.deepEqual(toolCallsFromText('```confronta_fogli\n{"prima": "a.xlsx", "dopo": "b.xlsx"}\n```', offered), [call])
  // A tool that was not offered, a block Fioca draws, or words around it: the answer stays an answer.
  assert.equal(toolCallsFromText(written, ['calcola']), null)
  assert.equal(toolCallsFromText('```grafico\n{"tipo":"barre","dati":[]}\n```', offered), null)
  assert.equal(toolCallsFromText(`Ecco: ${written}`, offered), null)
  assert.equal(toolCallsFromText('```calcola\n2+2\n```', offered), null)
})
