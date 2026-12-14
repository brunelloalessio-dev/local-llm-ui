// The window's questions about external programs (MCP). Window only: adding a program is choosing a
// command this computer runs, so none of this goes through operations.ts.
import { ipcMain } from 'electron'
import { computerTexts } from '../language'
import { choose } from './pending'
import { addServer, listServers, removeServer, setTool } from './servers'

/** Registers the `mcp` channel of the window. */
export function handleMcp(): void {
  const handlers = {
    list: listServers,
    add: addServer,
    remove: removeServer,
    setTool,
    decide: choose
  }
  ipcMain.handle('mcp', (_event, name: string, ...values: unknown[]) => {
    if (!Object.hasOwn(handlers, name)) throw new Error(computerTexts().errors.unknownOperation)
    return (handlers[name as keyof typeof handlers] as (...args: unknown[]) => unknown)(...values)
  })
}
