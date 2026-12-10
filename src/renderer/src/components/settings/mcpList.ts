import { createContext } from 'react'
import type { McpServerView } from '../../../../shared/mcp'
import { useProvided } from '../chat/conversation'

/** The programs shown in the Tools tab, and how to change them. */
export type McpList = {
  /** Null until the first reading is over. */
  servers: McpServerView[] | null
  /**
   * Runs a change and shows the new list, or why it did not work.
   *
   * @returns true if it worked
   */
  change: (run: () => Promise<McpServerView[]>) => Promise<boolean>
}

export const McpListContext = createContext<McpList | null>(null)

/** @returns the list around this row */
export const useMcpList = () => useProvided(McpListContext)
