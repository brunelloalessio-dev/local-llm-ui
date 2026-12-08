import type { Testi } from '../../shared/lingue/index'

/** Longest side of a photo sent to the model, in pixels. */
const MAX_SIDE = 1024

/**
 * Turns a picture picked by the user into a smaller JPEG, ready to attach.
 *
 * @param file The picture to prepare.
 * @param texts Error messages in the user's language.
 * @returns A `data:image/jpeg` URL, at most `MAX_SIDE` pixels on its longest side.
 * @throws If the file is not an image, is over 25 MB or cannot be drawn.
 */
export async function preparePhoto(file: File, texts: Testi['allegati']): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error(texts.scegliFoto)
  if (file.size > 25 * 1024 * 1024) throw new Error(texts.fotoPesante)
  const bitmap = await createImageBitmap(file)
  try {
    // Never enlarged: only pictures bigger than the limit are scaled.
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error(texts.fotoIlleggibile)
    ctx.drawImage(bitmap, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', 0.8)
  } finally {
    bitmap.close()
  }
}
