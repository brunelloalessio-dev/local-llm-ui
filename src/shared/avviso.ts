import type { OllamaStatus } from './types'

/** La riga sopra il campo di scrittura quando il server del modello non risponde. */
export function avvisoSpento({ error, gestisceMemoria }: Pick<OllamaStatus, 'error' | 'gestisceMemoria'>): string {
  // Il motivo arriva già con il suo punto: lasciandolo se ne vedrebbero due.
  const motivo = error ? `: ${error.replace(/\.$/, '')}` : ''
  return gestisceMemoria === false
    ? `Il server non risponde${motivo}. Controlla l'URL nelle impostazioni.`
    : `Ollama non è attivo${motivo}. Avvialo e controlla l'URL nelle impostazioni.`
}
