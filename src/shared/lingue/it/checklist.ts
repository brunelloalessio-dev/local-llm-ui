// What the computer says while preparing itself: the checklist of the first start.
export const checklist = {
  cannotCreatePython: 'Non riesco a creare la cartella di Python.',
  libraryFailed: 'La libreria non si è installata.',
  downloadInterrupted: 'Lo scaricamento si è interrotto. Riprova: riparte da dove era.',
  /** @param status HTTP status. */
  cannotDownload: (status: number) => `Ollama non riesce a scaricarlo (${status}).`,
  /** @param reason What Ollama said. */
  downloadFailed: (reason: string) => `Scaricamento non riuscito: ${reason}`,
  ollamaSilent: 'Ollama non risponde.',
  alreadyWriting: 'Il computer sta già scrivendo una risposta.',
  saidNothing: 'Il modello non ha risposto niente.',
  fiveMinutes: 'Dopo cinque minuti non ha ancora risposto.',
  // The trial: there is no message of the user, so it speaks the language of Fioca.
  trialSystem: 'Sei un assistente. Rispondi in italiano con una sola frase breve.',
  trialQuestion: 'Presentati.'
}
