import type { Testi } from '../../../../shared/lingue/index'

/**
 * What to tell the user when a copy did not come back whole.
 *
 * @param scartate chats that could not be read
 * @param scadute chats already older than the retention days
 * @param giorni how many days chats are kept
 * @param testi texts of the "data" tab
 * @returns one paragraph per reason, or an empty string if everything is there
 */
export function chatNonTornate(scartate: number, scadute: number, giorni: number, testi: Testi['impostazioni']['dati']): string {
  const righe: string[] = []
  if (scadute) righe.push(testi.scadute(giorni, scadute))
  if (scartate) righe.push(testi.scartate(scartate))
  return righe.join('\n\n')
}
