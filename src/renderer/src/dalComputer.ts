import { MAX_ATTACHMENTS } from '../../shared/attachments'
import type { Testi } from '../../shared/lingue/index'
import type { Attachment, InspectedFiles } from '../../shared/types'
import { preparaDocumento } from './documento'
import { preparaFoto } from './foto'

/**
 * Files read from the computer become the same attachments as the ones added with «+».
 *
 * @param elementi The files that were read: name, MIME type and bytes.
 * @param foto The photo already attached, if any.
 * @param documenti The documents already attached.
 * @param testi Error messages in the user's language.
 * @returns The photo and the documents to send, old and new together.
 * @throws If there would be a second photo or more than `MAX_ATTACHMENTS` documents.
 */
export async function allegaLetti(
  elementi: Extract<InspectedFiles, { esito: 'letti' }>['elementi'],
  foto: string | null,
  documenti: Attachment[],
  testi: Testi['allegati']
): Promise<{ foto: string | null; documenti: Attachment[] }> {
  const tutti = [...documenti]
  let immagine = foto
  for (const elemento of elementi) {
    const file = new File([new Uint8Array(elemento.dati)], elemento.nome, { type: elemento.mime })
    if (elemento.mime.startsWith('image/')) {
      if (immagine) throw new Error(testi.unaFoto)
      immagine = await preparaFoto(file, testi)
    } else {
      if (tutti.length >= MAX_ATTACHMENTS) throw new Error(testi.soloDue)
      tutti.push(await preparaDocumento(file, testi))
    }
  }
  return { foto: immagine, documenti: tutti }
}
