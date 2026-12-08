import type { OllamaStatus } from './types'

/** La riga sopra il campo di scrittura quando il server del modello non risponde. */
export function avvisoSpento({ error, gestisceMemoria }: Pick<OllamaStatus, 'error' | 'gestisceMemoria'>): string {
  // Il motivo arriva già con il suo punto: lasciandolo se ne vedrebbero due.
  const pulito = error?.replace(/\.$/, '') ?? ''
  // Certi motivi cominciano già così: ripeterlo sembrerebbe un errore di Fioca.
  if (gestisceMemoria !== false && pulito.startsWith('Ollama non è attivo')) {
    return `${pulito}. Avvialo e controlla l'URL nelle impostazioni.`
  }
  const motivo = pulito ? `: ${pulito}` : ''
  return gestisceMemoria === false
    ? `Il server non risponde${motivo}. Controlla l'URL nelle impostazioni.`
    : `Ollama non è attivo${motivo}. Avvialo e controlla l'URL nelle impostazioni.`
}
