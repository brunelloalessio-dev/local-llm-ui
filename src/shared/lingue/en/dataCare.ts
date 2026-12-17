// «Free space» and «Rebuild the search index»: the two small rows of Settings › Data.
import type { dataCare as model } from '../it/dataCare'

export const dataCare: typeof model = {
  spaceTitle: 'Free up space',
  spaceNote:
    'Removes the files Fioca left in the computer’s temporary folder: tried programs, scans, downloaded installers.',
  spaceFound: (size, files) => (files === 1 ? `1 file to remove, ${size}` : `${files} files to remove, ${size}`),
  spaceNothing: 'There is nothing to remove.',
  spaceDone: (size) => `Freed ${size}.`,
  spaceButton: 'Free up',
  diskTitle: 'Disk space',
  diskNote: 'How much is left where the chats and copies are. Under 5 GB Fioca warns you, with one notification a day.',
  diskFree: (size) => `Free: ${size}.`,
  diskLow: (size) => `Nearly full: ${size} left. Free some space or move the copies.`,
  diskUnknown: 'The space cannot be read.',
  indexTitle: 'Rebuild the search index',
  indexNote:
    'Makes the search by meaning forget its numbers: at the next search they are made again for every chat, including documents attached to old ones. The first time is slow.',
  indexButton: 'Rebuild',
  indexDone: 'Done: it is rebuilt at the next search.',
  indexBusy: 'The index is being made right now: try again shortly.'
}
