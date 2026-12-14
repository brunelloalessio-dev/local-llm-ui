import { app } from 'electron'
import { existsSync } from 'fs'
import { statfs } from 'fs/promises'
import { dirname, join } from 'path'
import { isLocalOllama } from '../shared/download'
import { isInstalled } from '../shared/recommendedModel'
import type { ModelList } from '../shared/types'
import { replyInProgress } from './chat'
import { computerTexts } from './language'
import { getSettings } from './store'
import { videoMemory } from './setup'
import { totalmem } from 'os'

/**
 * Free space on the disk holding Ollama's models.
 *
 * @returns bytes, or `null` if it cannot be known
 */
export async function spaceForModels(): Promise<number | null> {
  // Same place on Mac and Windows, unless OLLAMA_MODELS says otherwise.
  let folder = process.env.OLLAMA_MODELS || join(app.getPath('home'), '.ollama', 'models')
  // At the first model the folder may not exist yet: the disk of the one above counts.
  while (!existsSync(folder) && dirname(folder) !== folder) folder = dirname(folder)
  try {
    const disk = await statfs(folder)
    return disk.bavail * disk.bsize
  } catch {
    return null
  }
}

/**
 * The memory a model has to fit in: on a PC with an NVIDIA card its video memory, on a Mac (where
 * memory is shared) and elsewhere the computer's.
 *
 * @returns bytes
 */
async function memoryForModels(): Promise<number> {
  const videoGb = await videoMemory()
  return videoGb ? videoGb * 1024 ** 3 : totalmem()
}

/**
 * The models Ollama holds, with the space they take and what is left on the disk.
 * With an OpenAI-format server, or Ollama on another computer, the list is empty: those models are
 * not on this disk and are managed in their own program.
 *
 * @returns installed models (biggest first), their total size and the free space
 */
export async function listModels(): Promise<ModelList> {
  const settings = getSettings()
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  if (settings.provider === 'openai' || !isLocalOllama(root)) return { locale: false, modelli: [], liberoByte: null }
  try {
    const response = await fetch(`${root}/api/tags`, { signal: AbortSignal.timeout(2500) })
    if (!response.ok) return { locale: true, modelli: [], liberoByte: await spaceForModels() }
    const tags = (await response.json()) as {
      models?: { name?: string; model?: string; size?: number; remote_model?: string; remote_host?: string }[]
    }
    const modelli = (tags.models || [])
      .map((entry) => ({
        nome: entry.name || entry.model || '',
        // A cloud model is only a pointer: it takes no space here.
        byte: entry.remote_model || entry.remote_host || typeof entry.size !== 'number' ? 0 : entry.size,
        nuvola: Boolean(entry.remote_model || entry.remote_host),
        // «name» and «name:latest» are the same model for Ollama.
        inUso: isInstalled([entry.name || entry.model || ''], settings.defaultModel)
      }))
      .filter((entry) => entry.nome)
      .sort((a, b) => b.byte - a.byte)
    return { locale: true, modelli, liberoByte: await spaceForModels(), memoriaByte: await memoryForModels() }
  } catch {
    return { locale: true, modelli: [], liberoByte: null }
  }
}

/**
 * Deletes a model from Ollama, which frees its disk space.
 * ! The model in use for new chats is refused: the next chat would have nothing to answer with.
 *
 * @param name - the model, as listed
 * @throws if it is the model in use, or if Ollama refuses
 */
export async function deleteModel(name: string): Promise<void> {
  const settings = getSettings()
  const root = settings.ollamaUrl.replace(/\/+$/, '')
  const model = String(name)
  // Same shape of name as a download accepts: nothing else reaches Ollama.
  if (!/^[\w.:/-]{1,120}$/.test(model)) throw new Error(computerTexts().errors.modelNotHere)
  if (settings.provider === 'openai' || !isLocalOllama(root)) throw new Error(computerTexts().errors.modelNotHere)
  if (isInstalled([model], settings.defaultModel)) throw new Error(computerTexts().errors.modelInUse)
  if (replyInProgress()) throw new Error(computerTexts().errors.modelBusy)
  const response = await fetch(`${root}/api/delete`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model }),
    signal: AbortSignal.timeout(15_000)
  })
  if (!response.ok) throw new Error(computerTexts().errors.modelDeleteFailed(response.status))
}
