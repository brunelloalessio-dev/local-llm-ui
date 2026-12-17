/**
 * Reads the configuration file of Claude Desktop or Cursor (`mcpServers`) into the programs Fioca can add.
 * Pure: the file is read by the window's process, never by this code.
 */
import { MCP_COMMAND_MAX } from './limits'
import { programName } from './mcp'
import { isObject, oneLine } from './validate'

/** A program found in a configuration file. */
export type McpCandidate = { name: string; command: string; args: string[] }

/** Why a program in the file cannot be taken as it is. */
export type McpSkipReason = 'remote' | 'env' | 'invalid'

/** What was found: the programs to offer and the names left out, with the reason. */
export type McpImportRead = { found: McpCandidate[]; skipped: { name: string; reason: McpSkipReason }[] }

/**
 * Looks for the programs in the text of a configuration file.
 * ! A program that needs environment variables (usually keys) is left out: Fioca does not keep them.
 * A remote one (a `url`) is left out too: only programs started on this computer are added.
 *
 * @param text - the content of `claude_desktop_config.json` or Cursor's `mcp.json`
 * @returns the programs to offer and those left out; empty when the text is not such a file
 * @example readMcpConfig('{"mcpServers":{"files":{"command":"npx","args":["-y","pkg"]}}}')
 * // { found: [{ name: 'files', command: 'npx', args: ['-y', 'pkg'] }], skipped: [] }
 */
export function readMcpConfig(text: string): McpImportRead {
  const empty: McpImportRead = { found: [], skipped: [] }
  let root: unknown
  try {
    root = JSON.parse(text)
  } catch {
    return empty
  }
  const servers = isObject(root) ? root.mcpServers : undefined
  if (!isObject(servers)) return empty
  const read: McpImportRead = { found: [], skipped: [] }
  for (const [key, entry] of Object.entries(servers)) {
    const name = programName(key)
    if (!name || !isObject(entry)) continue
    const command = oneLine(entry.command, MCP_COMMAND_MAX)
    if (!command) {
      read.skipped.push({ name, reason: oneLine(entry.url, MCP_COMMAND_MAX) ? 'remote' : 'invalid' })
      continue
    }
    const args = Array.isArray(entry.args) ? entry.args.map((arg) => oneLine(arg, MCP_COMMAND_MAX)).filter(Boolean) : []
    if (isObject(entry.env) && Object.keys(entry.env).length) read.skipped.push({ name, reason: 'env' })
    else read.found.push({ name, command, args })
  }
  return read
}
