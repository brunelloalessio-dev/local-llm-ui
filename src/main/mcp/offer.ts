// What the model is offered in one reply: the functions switched on, with the names it will use.
import { MCP_DESCRIPTION_MAX, MCP_OFFER_SECONDS, MCP_SCHEMA_MAX, MCP_TOOLS_MAX } from '../../shared/limits'
import { offeredName, type McpServer } from '../../shared/mcp'
import type { ToolDef } from '../ollama'
import { connection, savedServers } from './servers'

/** One function offered in this reply. */
export type OfferedTool = { name: string; tool: string; server: McpServer; def: ToolDef }

/**
 * Starts the programs that have functions switched on and describes those functions. A program
 * that does not answer in a few seconds is left out of this reply: it goes on starting by itself.
 *
 * @param signal Stop gives up on programs still starting
 */
export async function offeredTools(signal: AbortSignal): Promise<OfferedTool[]> {
  const givenUp = new Promise<never[]>((resolve) => {
    setTimeout(() => resolve([]), MCP_OFFER_SECONDS * 1000)
    signal.addEventListener('abort', () => resolve([]), { once: true })
  })
  const perServer = savedServers().map(async (server, index) => {
    if (!server.tools.length) return []
    try {
      const tools = await Promise.race([connection(server).tools, givenUp])
      return tools
        .filter((tool) => server.tools.includes(tool.name) && JSON.stringify(tool.schema).length <= MCP_SCHEMA_MAX)
        .map((tool): OfferedTool => {
          const name = offeredName(index, tool.name)
          const description = `${server.name}: ${tool.description}`.slice(0, MCP_DESCRIPTION_MAX)
          const def: ToolDef = { type: 'function', function: { name, description, parameters: tool.schema } }
          return { name, tool: tool.name, server, def }
        })
    } catch (error) {
      console.error(error)
      return []
    }
  })
  return (await Promise.all(perServer)).flat().slice(0, MCP_TOOLS_MAX)
}
