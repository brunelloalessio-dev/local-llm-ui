/**
 * I pezzi di una risposta dicono dove vanno: così riceverli due volte, o dopo
 * aver riletto lo stato, non raddoppia niente.
 */
export function unisciPezzo(prima: string, pezzo: string, da?: number): string {
  if (!pezzo) return prima
  return prima.slice(0, da ?? prima.length) + pezzo
}

export function mettiVoce<T>(elenco: T[], voce: T, indice?: number): T[] {
  const nuovo = elenco.slice()
  nuovo[indice ?? nuovo.length] = voce
  return nuovo
}
