/**
 * External tools through MCP (Model Context Protocol): the shapes shared by the computer and the
 * window, and the pure logic around them. A "server" is a program running on this computer.
 */
import { MCP_COMMAND_MAX, MCP_NAME_MAX } from './limits'
import { oneLine } from './validate'

/** A program added by the user, as saved on this computer. */
export type McpServer = {
  id: string
  name: string
  command: string
  args: string[]
  /** Names of the functions the user switched on. */
  tools: string[]
}

/** A function a program offers. The description is written by the program: it is data. */
export type McpToolInfo = { name: string; description: string; schema: Record<string, unknown> }

/** One program as the Settings screen shows it. */
export type McpServerView = McpServer & {
  /** What the program offers; empty if it does not answer. */
  available: { name: string; description: string }[]
  /** Why it does not answer, if it does not. */
  error?: string
}

/** A call waiting for the user's yes, shown on the answer being written. */
export type McpAsk = {
  /** One per question: a click can only answer the card it was shown on. */
  id: string
  server: string
  tool: string
  /** The arguments as the model wrote them, one per line. */
  detail: string
  /** Web search is on: what is about to be read could go out. The card offers to switch it off. */
  web?: boolean
  /** Not a program: a reading from the computer's own apps. */
  reads?: 'calendar' | 'reminders' | 'documents'
}

/** What the user can answer to a waiting call. `offline` switches Web off first. */
export type McpChoice = 'once' | 'always' | 'offline' | 'no'

/** What the Settings screen and the card can ask. ! Window only: a program added is a command run. */
export type McpApi = {
  list: () => Promise<McpServerView[]>
  add: (name: string, commandLine: string) => Promise<McpServerView[]>
  remove: (id: string) => Promise<McpServerView[]>
  setTool: (id: string, tool: string, on: boolean) => Promise<McpServerView[]>
  decide: (askId: string, choice: McpChoice) => Promise<void>
  /** Reads the configuration file of Claude Desktop or Cursor (or one picked by hand) and lists what it holds. */
  importScan: () => Promise<McpImportOffer>
  /** Adds the programs of the last reading that the person ticked, by name. */
  importAdd: (names: string[]) => Promise<McpServerView[]>
}

/** What a configuration file holds, for the window to show: names only, the commands stay on the computer. */
export type McpImportOffer = {
  /** Where it was read: «Claude Desktop», «Cursor» or the file name. Empty when nothing was found or picked. */
  from: string
  found: { name: string; already: boolean }[]
  skipped: { name: string; reason: 'remote' | 'env' | 'invalid' }[]
}

/** How every offered name starts, so a result can be recognised in a saved chat. */
const PREFIX = 'mcp_'

/**
 * Whether a tool name in a chat belongs to an external program.
 *
 * @param name the tool name, as the model sees it
 */
export const isMcpName = (name: string | undefined): boolean => Boolean(name?.startsWith(PREFIX))

/**
 * The name a function takes in front of the model: only the characters every model server
 * accepts, at most 64, and different for functions with the same name in two programs.
 *
 * @param index position of the program in the list
 * @param tool the function's own name
 * @example offeredName(0, 'notes.search') // 'mcp_1_notes_search'
 */
export function offeredName(index: number, tool: string): string {
  return `${PREFIX}${index + 1}_${tool.replace(/[^a-zA-Z0-9_-]/g, '_')}`.slice(0, 64)
}

/**
 * Splits a command line into the program and its arguments. Quotes keep spaces together; nothing
 * else of a shell applies (no variables, no pipes).
 *
 * @param line what the user typed
 * @returns the parts, empty if there is nothing
 * @example splitCommand('npx -y pkg "/Users/me/My notes"') // ['npx', '-y', 'pkg', '/Users/me/My notes']
 */
export function splitCommand(line: string): string[] {
  const parts = oneLine(line, MCP_COMMAND_MAX).match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? []
  return parts.map((part) => part.replace(/"([^"]*)"|'([^']*)'/g, '$1$2')).filter(Boolean)
}

/**
 * The program's name as kept: one short line.
 *
 * @param value anything
 */
export const programName = (value: unknown): string => oneLine(value, MCP_NAME_MAX)

/**
 * One part of a command line for `cmd.exe`. It is quoted only when needed: a quoted program name
 * looked up in PATH makes `.cmd` files such as `npx` lose their own folder.
 *
 * @param part program or argument
 * @example quoteForCmd('C:\\My notes\\') // '"C:\\My notes\\\\"'
 */
export function quoteForCmd(part: string): string {
  if (part && !/[\s"&|<>^()]/.test(part)) return part
  // Backslashes before a quote, the closing one included, must be doubled.
  return `"${part.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`
}
