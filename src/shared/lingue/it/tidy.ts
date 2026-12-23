import type { TidyMoved, TidyProblem, TidyUndone } from '../../tidy'

/** «1 file» and «3 file» are the same word in Italian; what goes with them is not. */
const files = (count: number) => `${count} file`

/** Tidying the Downloads. */
export const tidy = {
  menu: 'Smista i Download',
  title: 'Smista i Download',
  subtitle: 'Fioca propone un nome e una cartella, tu scegli, lei sposta. Niente si cancella.',
  pickFrom: 'La cartella da smistare',
  pickTo: 'Dove mettere i file',
  from: 'Scegli la cartella…',
  fromLabel: 'Da smistare',
  toLabel: 'I file vanno in',
  change: 'Cambia',
  /** @param name The folder. @param count How many files it has. @param more Others left out. */
  folder: (name: string, count: number, more: number) =>
    `${name} · ${files(count)}${more ? ` (altri ${more} al prossimo giro)` : ''}`,
  empty: 'In questa cartella non ci sono file da smistare.',
  read: 'Leggi i file',
  readNote: 'Li legge il modello su questo computer. Per una quarantina di file ci vuole qualche minuto.',
  /** @param done How many files are done. @param total How many there are. */
  reading: (done: number, total: number) => `Letti ${done} di ${total}…`,
  stop: 'Ferma',
  /** @param name The name the file has now. */
  was: (name: string) => `era: ${name}`,
  /** @param name The file. */
  tick: (name: string) => `Sposta ${name}`,
  /** @param count How many old installers. */
  installer: (count: number) => (count === 1 ? '1 installer vecchio' : `${count} installer vecchi`),
  /** @param count How many second copies. */
  twin: (count: number) => (count === 1 ? '1 copia doppia' : `${count} copie doppie`),
  unknown: 'non so che cos’è: resta dov’è',
  unsure: 'non ne sono sicura: guarda tu',
  move: (count: number) => (count === 1 ? 'Sposta 1 file' : `Sposta ${count} file`),
  moving: 'Sposto…',
  undo: 'Annulla l’ultima volta',
  /** @param count How many files moved. @param day When, already written. */
  undoNote: (count: number, day: string) => `L’ultima volta: ${files(count)}, ${day}.`,
  moved: ({ moved, kept, twice }: TidyMoved) =>
    `${moved === 1 ? 'Spostato 1 file' : `Spostati ${moved} file`}.${kept ? ` ${kept === 1 ? '1 è rimasto' : `${kept} sono rimasti`} dov’era: qualcosa è cambiato nel frattempo, o un programma lo tiene aperto.` : ''}${twice ? ` ${twice === 1 ? '1 è' : `${twice} sono`} in tutti e due i posti perché un programma lo tiene aperto: chiudi il programma e premi «Annulla l’ultima volta».` : ''}`,
  undone: ({ back, changed, missing, failed }: TidyUndone) =>
    [
      back === 1 ? 'Rimesso a posto 1 file.' : `Rimessi a posto ${back} file.`,
      changed && `${files(changed)} cambiati dopo: restano dove sono.`,
      missing && `${files(missing)} non sono più dove li avevo messi.`,
      failed && `${files(failed)} non si spostano adesso: riprova.`
    ]
      .filter(Boolean)
      .join(' '),
  problems: {
    online: 'Serve un modello che resta su questo computer: i tuoi file non escono da qui.',
    busy: 'Sto facendo altro. Riprova tra poco.',
    model: 'Il modello non risponde. Controlla che sia acceso.',
    wide: 'Questa cartella è troppo grande o è del sistema: scegline una con dentro solo file tuoi.',
    gone: 'Non riesco a leggere la cartella.',
    stopped: 'Mi sono fermata: qui sotto c’è quello che avevo letto.',
    journal: 'Non riesco a scrivere il registro per annullare, quindi non sposto niente. Controlla lo spazio sul disco.'
  } as Record<TidyProblem, string>
}
