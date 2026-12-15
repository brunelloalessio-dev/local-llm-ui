// The notice above the chat after the chats came back from a daily copy.

export const restored = {
  region: 'Chat tornate da una copia',
  /** @param day the day of the copy, already written out («14 dicembre») */
  fromCopy: (day: string) =>
    `Il file delle chat si era rovinato: le chat sono tornate dalla copia del ${day}. Quello che hai scritto da quel giorno in poi può mancare.`,
  noCopy:
    'Il file delle chat si era rovinato e non c’era una copia da cui ripartire. Il file rovinato è stato messo da parte nella cartella dei dati di Fioca.',
  ok: 'Ho capito'
}
