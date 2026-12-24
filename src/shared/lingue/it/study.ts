// Study cards drawn from a document: the card under the answer, studied one at a time.
export const study = {
  title: 'Schede di studio',
  /** @param at numero della scheda @param total quante in tutto */
  position: (at: number, total: number) => `${at} di ${total}`,
  show: 'Mostra la risposta',
  /** «Quiz me»: a written answer, checked against the card. */
  replyLabel: 'Scrivi la tua risposta, se vuoi',
  check: 'Correggi',
  /** @param text quello che ha scritto */
  yours: (text: string) => `Hai scritto: ${text}`,
  /** @param list le parole della risposta che mancavano */
  missing: (list: string) => `Mancava: ${list}`,
  complete: 'C’era tutto l’essenziale.',
  knew: 'La sapevo',
  again: 'Da ripassare',
  /** @param known quante sapute @param total quante in tutto */
  done: (known: number, total: number) => `Fatto: ne sapevi ${known} su ${total}.`,
  /** @param count quante da ripassare */
  review: (count: number) => (count === 1 ? 'Ripassa quella sbagliata' : `Ripassa le ${count} sbagliate`),
  restart: 'Ricomincia',
  reviewMenu: 'Ripassa le sbagliate',
  /** @param count quante schede tornano oggi */
  dueMenu: (count: number) => `Da ripassare oggi · ${count}`,
  /** The deck of the day, from all the chats. */
  today: 'Carte di oggi',
  exam: 'Il giorno dell’esame',
  /** @param title Name of the chat. */
  examOf: (title: string) => `Esame di «${title}»`,
  /** @param days Days to the exam. @param left Cards still to do today. */
  examLine: (days: number, left: number) =>
    `${days === 0 ? 'L’esame è oggi' : days === 1 ? 'L’esame è domani: ripassa tutto' : `L’esame è tra ${days} giorni`}. ${left === 1 ? 'Oggi ne manca 1.' : left ? `Oggi ne mancano ${left}.` : 'Sei in pari.'}`,
  /** The cards asked aloud, with the candle. ! `how` names the words `quizWord` understands. */
  voice: {
    title: 'Interrogami a voce',
    right: 'Giusto, c’era tutto l’essenziale.',
    /** @param answer La risposta della scheda, letta ad alta voce. */
    answer: (answer: string) => `La risposta: ${answer}`,
    how: 'Di’ «la sapevo» o «da ripassare».',
    close: 'Chiudi',
    skip: 'Salta la lettura',
    /** After some phrases not understood it no longer listens on that card. */
    tap: 'Non ho capito: usa i tasti qui sotto.',
    /** @param count quante carte del giro tornano domani */
    tomorrow: (count: number) =>
      count === 0
        ? 'Domani non ne torna nessuna.'
        : count === 1
          ? 'Domani ne torna una.'
          : `Domani ne tornano ${count}.`
  },
  loading: 'Preparo le carte…',
  none: 'Per oggi hai finito. Le altre tornano nei prossimi giorni.',
  /** @param title la chat da cui viene la scheda */
  fromChat: (title: string) => `Dalla chat «${title}»`,
  /** @param days tra quanti giorni torna */
  away: (days: number) => (days === 1 ? 'Se la sapevi, torna domani.' : `Se la sapevi, torna tra ${days} giorni.`),
  unreachable: 'Il computer non risponde: la risposta non è salvata. Riprova.'
}
