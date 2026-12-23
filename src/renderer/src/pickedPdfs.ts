// The PDFs picked in a browser, kept at hand while the page is open: a phone has no other way to draw their pages
// again, since the computer never gives a file to another device. Nothing is written: closing the page forgets them.
import { PICKED_PDFS_MAX } from '../../shared/limits'
import type { Attachment } from '../../shared/types'

const picked = new Map<string, File>()

/** The same document in the message: its name, and its text without comparing all of it. */
const keyOf = ({ nome: name, testo: text }: Attachment): string => [name, text.length, text.slice(0, 200)].join('\n')

/** Keeps the file a document was read from. The oldest goes when there are too many. */
export function keepPicked(doc: Attachment, file: File): void {
  picked.set(keyOf(doc), file)
  if (picked.size > PICKED_PDFS_MAX) picked.delete(picked.keys().next().value!)
}

/** @returns the bytes of the PDF a document was read from, or null when it was picked elsewhere or before */
export async function pickedPdf(doc: Attachment): Promise<Uint8Array | null> {
  const file = picked.get(keyOf(doc))
  return file ? new Uint8Array(await file.arrayBuffer()) : null
}

/** @returns whether the file of a document is still at hand */
export const hasPicked = (doc: Attachment): boolean => picked.has(keyOf(doc))
