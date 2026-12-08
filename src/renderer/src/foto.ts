import type { Testi } from '../../shared/lingue/index'

/** Longest side of a photo sent to the model, in pixels. */
const LATO = 1024

/**
 * Turns a picture picked by the user into a smaller JPEG, ready to attach.
 *
 * @param file The picture to prepare.
 * @param testi Error messages in the user's language.
 * @returns A `data:image/jpeg` URL, at most `LATO` pixels on its longest side.
 * @throws If the file is not an image, is over 25 MB or cannot be drawn.
 */
export async function preparaFoto(file: File, testi: Testi['allegati']): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error(testi.scegliFoto)
  if (file.size > 25 * 1024 * 1024) throw new Error(testi.fotoPesante)
  const bitmap = await createImageBitmap(file)
  try {
    // Never enlarged: only pictures bigger than the limit are scaled.
    const scale = Math.min(1, LATO / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error(testi.fotoIlleggibile)
    ctx.drawImage(bitmap, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', 0.8)
  } finally {
    bitmap.close()
  }
}
