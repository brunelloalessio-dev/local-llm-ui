// Tidying the Downloads.
import type { Testi } from '../it'

const files = (count: number) => (count === 1 ? '1 file' : `${count} files`)

export const tidy: Testi['tidy'] = {
  menu: 'Tidy the Downloads',
  title: 'Tidy the Downloads',
  subtitle: 'Fioca proposes a name and a folder, you choose, it moves. Nothing is deleted.',
  pickFrom: 'The folder to tidy',
  pickTo: 'Where the files go',
  from: 'Choose the folder…',
  fromLabel: 'To tidy',
  toLabel: 'Files go to',
  change: 'Change',
  folder: (name, count, more) => `${name} · ${files(count)}${more ? ` (${more} more next time)` : ''}`,
  empty: 'There are no files to tidy in this folder.',
  read: 'Read the files',
  readNote: 'The model on this computer reads them. Forty files take a few minutes.',
  reading: (done, total) => `${done} of ${total} read…`,
  stop: 'Stop',
  was: (name) => `was: ${name}`,
  tick: (name) => `Move ${name}`,
  installer: (count) => (count === 1 ? '1 old installer' : `${count} old installers`),
  twin: (count) => (count === 1 ? '1 second copy' : `${count} second copies`),
  unknown: 'I do not know what it is: it stays where it is',
  unsure: 'I am not sure: have a look',
  move: (count) => `Move ${files(count)}`,
  moving: 'Moving…',
  undo: 'Undo the last time',
  undoNote: (count, day) => `The last time: ${files(count)}, ${day}.`,
  moved: ({ moved, kept, twice }) =>
    `${files(moved)} moved.${kept ? ` ${kept} stayed: something had changed in the meantime, or a program has them open.` : ''}${twice ? ` ${twice} are in both places, because a program has them open: close it and press “Undo the last time”.` : ''}`,
  undone: ({ back, changed, missing, failed }) =>
    [
      `${files(back)} put back.`,
      changed && `${files(changed)} changed afterwards: left where they are.`,
      missing && `${files(missing)} no longer where I had put them.`,
      failed && `${files(failed)} cannot be moved now: try again.`
    ]
      .filter(Boolean)
      .join(' '),
  problems: {
    online: 'It needs a model that stays on this computer: your files do not leave it.',
    busy: 'I am doing something else. Try again in a moment.',
    model: 'The model does not answer. Check that it is on.',
    wide: 'This folder is too large, or belongs to the system: choose one with only your files in it.',
    gone: 'I cannot read the folder.',
    stopped: 'I stopped: below is what I had read.',
    journal: 'I cannot write the record needed to undo, so I move nothing. Check the space on the disk.'
  }
}
