// Errors that say what to do, «Ricontrolla» and the reasons of a bad mark.
export const reliability = {
  whatToDo: 'Cosa puoi fare',
  /** One line per family of errors (`shared/errorAdvice.ts`). */
  advice: {
    offline: 'Fioca non raggiunge il modello: controlla che Ollama, o il server, sia aperto.',
    timeout: 'Il modello ci ha messo troppo. Riprova; se la chat è lunga, aprine una nuova.',
    memory: 'Il modello non entra nella memoria: scegline uno più piccolo o abbassa «Memoria della chat».',
    model: 'Il modello di questa chat manca: scegline un altro dal selettore o installalo.',
    context: 'La chat è troppo lunga per il modello: riassumila o aprine una nuova.',
    serverContext:
      'Nel programma che fa girare il modello (LM Studio, Jan…) alza il contesto ad almeno 16.000. Se lo è già, riassumi la chat.',
    empty: 'Il modello non ha scritto niente. Riprova, magari con «Ragiona» spento.',
    other: 'Riprova. Se succede ancora, Impostazioni › Dati › Errori aiuta a capire.'
  },
  actions: {
    retry: 'Riprova',
    newChat: 'Nuova chat',
    compact: 'Riassumi la chat',
    settings: 'Apri le impostazioni'
  },
  /** @param model The smaller model the answer is redone with. */
  retrySmaller: (model: string) => `Riprova con ${model}`,
  /** Said under an error when a request of this kind had already failed in the chat. */
  kindFailed: {
    photo: 'Anche una richiesta con una foto era già fallita con questo modello.',
    document: 'Anche una richiesta con un documento era già fallita con questo modello.',
    long: 'Anche un messaggio così lungo era già fallito con questo modello.',
    web: 'Anche una richiesta con la ricerca sul web era già fallita con questo modello.'
  },
  /** The button of the error card and the one thing it found (`shared/whyNoReply.ts`). */
  check: 'Perché non risponde?',
  checking: 'Controllo…',
  cause: {
    closed: 'Ollama (o il server) non risponde: aprilo, poi riprova.',
    /** @param model The model of the chat. */
    missing: (model: string) => `Il modello «${model}» non è installato: scegline un altro o scaricalo.`,
    /** @param model The model of the chat. */
    tight: (model: string) =>
      `«${model}» non entra nella memoria libera adesso: chiudi un programma o scegli un modello più piccolo.`,
    ok: 'Ollama e il modello ci sono, e la memoria basta: riprova.'
  },
  recheck: 'Ricontrolla',
  whyBad: 'Cosa non andava?',
  reasons: {
    wrong: 'Sbagliata',
    invented: 'Inventata',
    long: 'Troppo lunga',
    noTools: 'Senza strumenti'
  },
  reasonSaved: 'Segnato. Resta solo su questo computer.',
  /** In «Come vanno i modelli»: the reasons of the answers marked to improve. */
  reasonsLine: 'Motivi',
  decisions: {
    title: 'Cosa ho deciso finora',
    titles: { decisions: 'Decisioni', todos: 'Da fare', facts: 'Fatti' },
    reading: 'Leggo la chat…',
    empty: 'Niente di deciso, per ora.',
    /** @param time Hour and minutes, already written. */
    when: (time: string) => `Aggiornato alle ${time}, dal modello della chat. Può sbagliare: ricontrolla.`,
    update: 'Aggiorna',
    copy: 'Copia',
    copied: 'Copiato',
    close: 'Chiudi'
  }
}
