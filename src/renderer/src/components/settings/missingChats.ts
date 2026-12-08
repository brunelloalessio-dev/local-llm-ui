import type { Testi } from '../../../../shared/lingue/index'

/** Cosa dire se una copia non è tornata tutta. Vuoto se c'è tutto. */
export function chatNonTornate(scartate: number, scadute: number, giorni: number, testi: Testi['impostazioni']['dati']): string {
  const righe: string[] = []
  if (scadute) righe.push(testi.scadute(giorni, scadute))
  if (scartate) righe.push(testi.scartate(scartate))
  return righe.join('\n\n')
}
