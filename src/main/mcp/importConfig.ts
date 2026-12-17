// «Import from Claude Desktop or Cursor» in Settings › Tools: reads the configuration file of one of them and
// adds the programs the person ticks. Nothing is switched on: each program still needs its functions turned on,
// and every use still asks for a yes on the card.
// ! Window only (IPC). The window only gets names: the commands of the last reading stay here, so a page cannot
// ! make Fioca run a command it invented.
import { app, BrowserWindow, dialog } from 'electron'
import { existsSync, readFileSync, statSync } from 'fs'
import { basename, join } from 'path'
import { MCP_CONFIG_FILE_MAX, MCP_NAME_MAX } from '../../shared/limits'
import { type McpImportOffer, type McpServer, type McpServerView } from '../../shared/mcp'
import { readMcpConfig, type McpCandidate } from '../../shared/mcpImport'
import { computerTexts } from '../language'
import { oneLine } from '../../shared/validate'
import { addProgram, listServers, savedServers } from './servers'

/** The last reading: what `importAdd` may add. */
let last: McpCandidate[] = []

/**
 * Where the two programs keep their file on this computer.
 *
 * @returns the name shown and the path, for the places that exist
 */
function knownFiles(): { from: string; path: string }[] {
  const places = [
    { from: 'Claude Desktop', path: join(app.getPath('appData'), 'Claude', 'claude_desktop_config.json') },
    { from: 'Cursor', path: join(app.getPath('home'), '.cursor', 'mcp.json') }
  ]
  return places.filter((place) => existsSync(place.path))
}

/**
 * Reads a configuration file.
 *
 * @param path the file
 * @returns what it holds; nothing if it is too big or unreadable
 */
function readFile(path: string): ReturnType<typeof readMcpConfig> {
  try {
    if (statSync(path).size > MCP_CONFIG_FILE_MAX) return { found: [], skipped: [] }
    return readMcpConfig(readFileSync(path, 'utf8'))
  } catch {
    return { found: [], skipped: [] }
  }
}

/**
 * Looks in the places of Claude Desktop and Cursor; if neither has a file, asks for one.
 *
 * @param window the window to put the dialog on
 * @returns the names found, the ones already added marked, and the ones left out with the reason
 */
export async function importScan(window: BrowserWindow | null): Promise<McpImportOffer> {
  const merged = new Map<string, McpCandidate>()
  const skipped: McpImportOffer['skipped'] = []
  const from: string[] = []
  /** Reads one file into the lists; true if it held any program. */
  const take = (source: { from: string; path: string }): boolean => {
    const read = readFile(source.path)
    if (!read.found.length && !read.skipped.length) return false
    from.push(source.from)
    for (const item of read.found) if (!merged.has(item.name)) merged.set(item.name, item)
    skipped.push(...read.skipped)
    return true
  }
  // The usual places first; if neither holds a program, the person picks the file.
  const known = knownFiles().map(take)
  if (!known.some(Boolean)) {
    const texts = computerTexts().tools
    const options = {
      title: texts.importPick,
      properties: ['openFile' as const],
      filters: [{ name: 'JSON', extensions: ['json'] }],
      defaultPath: app.getPath('home')
    }
    const picked = window ? await dialog.showOpenDialog(window, options) : await dialog.showOpenDialog(options)
    if (!picked.canceled && picked.filePaths[0])
      take({ from: basename(picked.filePaths[0]), path: picked.filePaths[0] })
  }
  last = [...merged.values()]
  const saved = savedServers()
  const same = (item: McpCandidate) => saved.some((server) => sameProgram(server, item))
  return { from: from.join(' · '), found: last.map((item) => ({ name: item.name, already: same(item) })), skipped }
}

/**
 * Adds the ticked programs of the last reading, one by one, stopping at the limit.
 *
 * @param names the names ticked
 * @returns the list of programs, as `list` gives it
 * @throws past the most programs that can be added
 */
export async function importAdd(names: unknown): Promise<McpServerView[]> {
  const wanted = new Set((Array.isArray(names) ? names : []).map((name) => oneLine(name, MCP_NAME_MAX)).filter(Boolean))
  for (const item of last) {
    if (!wanted.has(item.name)) continue
    const saved = savedServers()
    if (saved.some((server) => sameProgram(server, item))) continue
    await addProgram(item.name, item.command, item.args)
  }
  return listServers()
}

/**
 * Whether a saved program is the one read from the file: same name, command and arguments.
 *
 * @param server the program saved
 * @param item the program read
 */
function sameProgram(server: McpServer, item: McpCandidate): boolean {
  return server.name === item.name && server.command === item.command && server.args.join('\0') === item.args.join('\0')
}
