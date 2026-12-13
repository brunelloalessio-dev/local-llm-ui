// Comparing two attached documents: the button and the panel.
export const compare = {
  open: 'Confronta',
  close: 'Chiudi',
  title: 'Confronto',
  previous: 'Cambio precedente',
  next: 'Cambio successivo',
  cut: 'Un documento era troppo lungo: il confronto si ferma dove è stato tagliato.',
  /** @param count Places that changed. */
  changes: (count: number) => (count === 0 ? 'Sono uguali' : count === 1 ? '1 cambio' : `${count} cambi`)
}
