// Recording a meeting from the microphone: the button, the bar while it records and what can go wrong.
export const meeting = {
  name: 'Registra una riunione',
  help: 'Registra dal microfono, poi trascrive sul computer e prepara il riassunto.',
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
  fileName: (stamp: string) => `Riunione ${stamp}.wav`
}
