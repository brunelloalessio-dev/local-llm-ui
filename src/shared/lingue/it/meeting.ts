// Recording a meeting from the microphone, and the computer's sound if chosen: the button, its menu, the bar
// while it records and what can go wrong.
export const meeting = {
  name: 'Registra una riunione',
  help: 'Registra la riunione, poi trascrive sul computer e prepara il riassunto.',
  /** The two lines of the button's menu. */
  microphoneOnly: 'Solo microfono',
  withComputer: 'Microfono e audio del computer',
  /** What the bar says is being recorded, for the screen reader. */
  sources: { microphone: 'Dal microfono', both: 'Dal microfono e dall’audio del computer' },
  computerDenied:
    'Per l’audio del computer il Mac vuole il permesso di registrare schermo e audio, in Impostazioni di Sistema › Privacy e sicurezza: Fioca tiene solo il suono. Intanto registro il microfono.',
  computerMissing: 'L’audio del computer non arriva: registro solo il microfono.',
  /** @param time How long it has been recording, as `12:41`. */
  recording: (time: string) => `Registro · ${time}`,
  only: 'Resta sul computer',
  stop: 'Ferma e trascrivi',
  cancel: 'Scarta',
  transcribing: 'Trascrivo la registrazione…',
  denied: 'Il microfono non è permesso: si abilita in Impostazioni di Sistema › Privacy e sicurezza › Microfono.',
  failed: 'Non riesco a registrare.',
  tooLong: 'La registrazione si è fermata da sola: il limite è di 90 minuti.',
  /** @param stamp The date and time, as `2026-12-12 15.30`. */
  fileName: (stamp: string) => `Riunione ${stamp}.wav`,
  list: 'Riunioni',
  listTitle: 'Riunioni',
  listSubtitle: 'Quelle registrate da qui. Il file resta quello del messaggio.',
  loading: 'Leggo le riunioni…',
  empty: 'Nessuna riunione. Registra dal tasto delle riunioni nel campo del messaggio.',
  play: 'Riascolta',
  playing: 'In riproduzione',
  hearHint: 'Tocca una frase per riascoltarla da lì; un altro tocco la ferma.',
  /** @param at Minute and second. */
  hearFrom: (at: string) => `Riascolta da ${at}`,
  player: 'La registrazione',
  missing: 'La registrazione non c’è più.',
  replayFailed: 'Non riesco a riascoltarla.'
}
