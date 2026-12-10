// A made-up MCP program for the tests: one function that finds a note. With `old` as argument it
// speaks the revision with the `initialize` handshake.
import { createInterface } from 'node:readline'

const old = process.argv.includes('old')
const tools = [
  {
    name: 'cerca_note',
    description: 'Cerca nelle note.',
    inputSchema: { type: 'object', properties: { testo: { type: 'string' } } }
  }
]
let ready = false

const send = (message) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`)

createInterface({ input: process.stdin }).on('line', (line) => {
  const { id, method, params } = JSON.parse(line)
  if (id === undefined) return
  const fail = () => send({ id, error: { code: -32601, message: 'unknown method' } })
  if (method === 'server/discover')
    return old ? fail() : send({ id, result: { supportedVersions: ['2026-07-28'], capabilities: {} } })
  if (method === 'initialize') {
    if (!old) return fail()
    ready = true
    return send({ id, result: { protocolVersion: params.protocolVersion, capabilities: {} } })
  }
  if (old && !ready) return fail()
  if (method === 'tools/list') return send({ id, result: { tools } })
  if (method === 'tools/call') {
    const text = `Nota trovata: «${params.arguments.testo}», la caldaia si controlla a ottobre.`
    return send({ id, result: { content: [{ type: 'text', text }] } })
  }
  return fail()
})
