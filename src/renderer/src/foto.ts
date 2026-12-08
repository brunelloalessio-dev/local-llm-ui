import type { Testi } from '../../shared/lingue/index'

const LATO = 1024

export async function preparaFoto(file: File, testi: Testi['allegati']): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error(testi.scegliFoto)
  if (file.size > 25 * 1024 * 1024) throw new Error(testi.fotoPesante)
  const bitmap = await createImageBitmap(file)
  try {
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
