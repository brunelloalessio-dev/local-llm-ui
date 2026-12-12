// Small scripts the model proposes: the card under the answer and the switch in the Settings.
export const code = {
  gone: 'Questa scheda non c’è più.',
  off: 'I programmi proposti dal modello sono spenti nelle Impostazioni.',
  busy: 'Un altro programma è ancora in corso: aspetta che finisca.',
  noSandbox: 'Manca il programma che isola i programmi sul Mac: non si esegue niente.',
  noPython: 'Python non si trova: controlla il percorso nelle Impostazioni.',
  cardTitle: 'Eseguire questo programma?',
  run: 'Esegui',
  no: 'Non ora',
  running: 'In corso…',
  dropped: 'Non eseguito.',
  /** Under the code while it has not run yet. */
  safeMac: 'Gira sul tuo computer, senza rete e senza scrivere fuori da una cartella temporanea.',
  safeOther: 'Gira sul tuo computer, in una cartella temporanea, e si ferma dopo pochi secondi. Guarda bene il codice.',
  output: 'Uscita',
  errors: 'Errori',
  nothing: '(niente)',
  stopped: 'Fermato: ha superato il tempo massimo.',
  /** @param seconds How long it took. */
  took: (seconds: string) => `${seconds} s`,
  /** @param code The exit code. */
  failed: (code: number | null) => `Finito con errore (codice ${code ?? '?'}).`,
  /** The group in the Settings. */
  settings: {
    title: 'Programmi proposti dal modello',
    text: 'Il modello può proporre un piccolo programma Python per un calcolo esatto. Lo vedi e lo lanci tu con «Esegui»: da solo non parte mai. Sul Mac non usa la rete e non scrive fuori da una cartella temporanea; su Windows ha solo la cartella temporanea e un tempo massimo. Solo con un modello che resta sul computer, e solo dalla finestra.'
  }
}
