import { MAX_ATTACHMENTS, MAX_PHOTOS } from '../../shared/attachments'
import type { Testi } from '../../shared/lingue/index'
import type { Attachment, InspectedFiles } from '../../shared/types'
import { prepareDocument } from './textDocument'
import { preparePhoto } from './photo'

/**
 * Files read from the computer become the same attachments as the ones added with «+».
 *
 * @param items The files that were read: name, MIME type and bytes.
 * @param photos The photos already attached.
 * @param documents The documents already attached.
 * @param texts Error messages in the user's language.
 * @returns The photos and the documents to send, old and new together.
 * @throws If there would be more than `MAX_PHOTOS` photos or more than `MAX_ATTACHMENTS` documents.
 */
export async function attachFromComputer(
  items: Extract<InspectedFiles, { esito: 'letti' }>['elementi'],
  photos: string[],
  documents: Attachment[],
  texts: Testi['allegati']
): Promise<{ foto: string[]; documenti: Attachment[] }> {
  const all = [...documents]
  const pictures = [...photos]
  for (const item of items) {
    const file = new File([new Uint8Array(item.dati)], item.nome, { type: item.mime })
    if (item.mime.startsWith('image/')) {
      if (pictures.length >= MAX_PHOTOS) throw new Error(texts.unaFoto)
      pictures.push(await preparePhoto(file, texts))
    } else {
      if (all.length >= MAX_ATTACHMENTS) throw new Error(texts.soloDue)
      all.push(await prepareDocument(file, texts))
    }
  }
  return { foto: pictures, documenti: all }
}
