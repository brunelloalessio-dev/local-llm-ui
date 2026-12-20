/**
 * What a paired computer is, as the server's window shows it. The key itself is never here:
 * the server only keeps its hash.
 */
export type DeviceKey = {
  id: string
  name: string
  created: number
  /** When the key was last used, or null if never. */
  lastUsed: number | null
}
