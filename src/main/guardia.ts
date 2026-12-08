import { isIP } from 'net'
import { hostname } from 'os'

/**
 * La rete di casa resta aperta, ma un sito visitato nel browser non deve poter
 * usare Fioca. Due controlli: il nome con cui si chiama il server e chi manda.
 */

const DI_CASA = ['.local', '.lan', '.home.arpa', '.ts.net']

/** Un sito esterno non può puntare un proprio nome sul Mac (DNS rebinding). */
export function hostAmmesso(host: string): boolean {
  let nome = ''
  try {
    nome = new URL(`http://${host}`).hostname.toLowerCase()
  } catch {
    return false
  }
  nome = nome.replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (!nome) return false
  if (isIP(nome)) return true
  // Un nome senza punti non si registra in rete: è per forza di casa.
  if (!nome.includes('.')) return true
  return DI_CASA.some((coda) => nome.endsWith(coda)) || nome === hostname().toLowerCase()
}

/** La pagina pubblica di Fioca, oppure la pagina servita da questo stesso indirizzo. */
export function origineAmmessa(origin: string, host: string, paginaPubblica: string): boolean {
  if (origin === paginaPubblica.replace(/\/$/, '')) return true
  try {
    return Boolean(host) && new URL(origin).host === host
  } catch {
    return false
  }
}
