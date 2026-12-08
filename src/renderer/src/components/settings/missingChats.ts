import type { Testi } from '../../../../shared/lingue/index'

/**
 * What to tell the user when a copy did not come back whole.
 *
 * @param dropped chats that could not be read
 * @param expired chats already older than the retention days
 * @param days how many days chats are kept
 * @param labels texts of the "data" tab
 * @returns one paragraph per reason, or an empty string if everything is there
 */
export function missingChatsMessage(
  dropped: number,
  expired: number,
  days: number,
  labels: Testi['impostazioni']['dati']
): string {
  const lines: string[] = []
  if (expired) lines.push(labels.scadute(days, expired))
  if (dropped) lines.push(labels.scartate(dropped))
  return lines.join('\n\n')
}
