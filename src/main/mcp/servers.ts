// The programs the user added, their file and the running copies.
// ! They have their own file on purpose: settings, backups and the network never carry a command to run.
import { app } from 'electron'
import { readFileSync, renameSync, writeFileSync } from 'fs'
import { join } from 'path'
import { MCP_SERVERS_MAX, MCP_TOOLS_MAX } from '../../shared/limits'
import { programName, splitCommand, type McpServer, type McpServerView, type McpToolInfo } from '../../shared/mcp'
import { cutText, isObject } from '../../shared/validate'
import { computerTexts } from '../language'
import { McpClient } from './client'

/** A running program and what it offers. */
type Running = { client: McpClient; tools: Promise<McpToolInfo[]> }

const running = new Map<string, Running>()

/** Path of the file holding the configured programs. */
const file = () => join(app.getPath('userData'), 'mcp.json')

/** The programs added, as saved. A missing or broken file means none. */
export function savedServers(): McpServer[] {
  try {
    const data = JSON.parse(readFileSync(file(), 'utf8')) as unknown
    if (!Array.isArray(data)) return []
    return data.filter(
      (item): item is McpServer =>
        isObject(item) && Boolean(item.id && item.command) && Array.isArray(item.args) && Array.isArray(item.tools)
    )
  } catch {
    return []
  }
}

/** Writes the list, all or nothing. */
function save(servers: McpServer[]): void {
  writeFileSync(`${file()}.tmp`, JSON.stringify(servers, null, 2), { encoding: 'utf8', mode: 0o600 })
  renameSync(`${file()}.tmp`, file())
}

/**
 * The running copy of a program, started if needed.
 *
 * @param server the program
 * @returns its client and what it offers; the promise fails if it does not start
 */
export function connection(server: McpServer): Running {
  const current = running.get(server.id)
  if (current && !current.client.closed) return current
  const client = new McpClient(server.command, server.args)
  const tools = client.connect().then(() => client.listTools())
  const created = { client, tools }
  running.set(server.id, created)
  // A failed start is tried again next time.
  tools.catch(() => {
    client.close()
    if (running.get(server.id) === created) running.delete(server.id)
  })
  return created
}

/** Stops one program. */
function stop(id: string): void {
  running.get(id)?.client.close()
  running.delete(id)
}

/** Stops every program: the app is closing. */
export function stopServers(): void {
  for (const id of running.keys()) stop(id)
}

/** The list for the Settings screen, with what each program offers now. */
export async function listServers(): Promise<McpServerView[]> {
  return Promise.all(
    savedServers().map(async (server) => {
      try {
        const tools = await connection(server).tools
        const available = tools.map(({ name, description }) => ({ name, description: cutText(description, 200) }))
        return { ...server, available }
      } catch (error) {
        console.error(error)
        return { ...server, available: [], error: computerTexts().tools.noAnswer }
      }
    })
  )
}

/**
 * Adds a program. Nothing of what it offers is switched on yet.
 *
 * @param name how the user calls it
 * @param commandLine program and arguments
 * @throws if the name or the command is missing, or there are too many programs
 */
export async function addServer(name: unknown, commandLine: unknown): Promise<McpServerView[]> {
  const [command, ...args] = splitCommand(String(commandLine ?? ''))
  return addProgram(programName(name), command, args)
}

/**
 * Adds a program whose command is already split: the typed line, or a configuration file read.
 *
 * @param title how the user calls it
 * @param command the program
 * @param args its arguments
 * @throws if the name or the command is missing, or there are too many programs
 */
export async function addProgram(title: string, command: string | undefined, args: string[]): Promise<McpServerView[]> {
  const servers = savedServers()
  if (!title || !command) throw new Error(computerTexts().tools.missing)
  if (servers.length >= MCP_SERVERS_MAX) throw new Error(computerTexts().tools.tooMany(MCP_SERVERS_MAX))
  save([...servers, { id: crypto.randomUUID(), name: title, command, args, tools: [] }])
  return listServers()
}

/** Removes a program and stops it. */
export async function removeServer(id: unknown): Promise<McpServerView[]> {
  stop(String(id))
  save(savedServers().filter((server) => server.id !== id))
  return listServers()
}

/**
 * Switches one function on or off.
 *
 * @throws past the most functions that can be on together
 */
export async function setTool(id: unknown, tool: unknown, on: unknown): Promise<McpServerView[]> {
  const servers = savedServers()
  const server = servers.find((item) => item.id === id)
  const name = cutText(tool, 200)
  if (server && name) {
    const others = server.tools.filter((item) => item !== name)
    const total = servers.reduce((sum, item) => sum + item.tools.length, 0)
    if (on && total >= MCP_TOOLS_MAX && !server.tools.includes(name))
      throw new Error(computerTexts().tools.tooManyTools(MCP_TOOLS_MAX))
    server.tools = on ? [...others, name] : others
    save(servers)
  }
  return listServers()
}

/**
 * Runs one function of a program, starting the program again if it had exited.
 *
 * @throws if the program was removed meanwhile, does not start or does not answer
 */
export async function callServer(server: McpServer, tool: string, args: Record<string, unknown>, signal: AbortSignal) {
  if (!savedServers().some((item) => item.id === server.id)) throw new Error('removed')
  const { client, tools } = connection(server)
  // A program just started again must finish its greeting first. Stop does not wait for it.
  await Promise.race([tools, new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }))])
  return client.callTool(tool, args, signal)
}
