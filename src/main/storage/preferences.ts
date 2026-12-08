import { leggiNoteDaFile, mancaQualcheFile, percorsoQuaderno, scriviQuaderni } from '../quaderniFile'
import { baseNotebook } from '../../shared/notebooks'
import type { Settings } from '../../shared/types'
import { pythonAccettato, clampSettings } from './settings'
import { data } from './state'
import { persist } from './disk'
import { cambiaDigest } from './automations'

/**
 * Applies a settings change: validates it, keeps projects, chats, digest and note files in
 * step, and saves.
 *
 * @param partial - only the fields to change
 * @param adesso - the current moment, for the digest
 * @returns the resulting settings
 */
export function updateSettings(partial: Partial<Settings>, adesso = new Date()): Settings {
  if (partial.quaderni === undefined) allineaQuaderni()
  const corretto =
    partial.pythonPath === undefined
      ? partial
      : { ...partial, pythonPath: pythonAccettato(partial.pythonPath, data.settings.pythonPath) }
  const next: Settings = { ...data.settings, ...corretto }
  if (typeof partial.nota === 'string' && partial.quaderni === undefined) {
    const id = partial.quadernoId || data.settings.quadernoId
    next.quaderni = next.quaderni.map((quaderno) => (quaderno.id === id ? { ...quaderno, nota: partial.nota as string } : quaderno))
  }
  const digestPrima = data.settings.digestOra
  data.settings = clampSettings(next)
  // Settings sends every field back: only a different value touches the automation.
  if (data.settings.digestOra !== digestPrima) cambiaDigest(data.settings.digestOra, adesso)
  for (const conversation of data.conversations) {
    // Chats of a deleted project stay, outside the folders.
    if (!conversation.quadernoId || !data.settings.quaderni.some((quaderno) => quaderno.id === conversation.quadernoId)) {
      conversation.quadernoId = baseNotebook(data.settings.quaderni).id
    }
  }
  try {
    scriviQuaderni(data.settings.quaderni)
  } catch {
    /* the note stays in dati.json even if the file cannot be written */
  }
  persist()
  return data.settings
}

/**
 * Reads the Markdown note files again, creating the missing ones.
 *
 * @returns true if a note had changed and was saved; false also on error
 */
export function allineaQuaderni(): boolean {
  try {
    const letti = leggiNoteDaFile(data.settings.quaderni)
    const prima = JSON.stringify(data.settings.quaderni)
    const diversi = JSON.stringify(letti) !== prima
    if (diversi) {
      data.settings = clampSettings({ ...data.settings, quaderni: letti })
      scriviQuaderni(data.settings.quaderni)
      persist()
      return true
    }
    if (mancaQualcheFile(data.settings.quaderni)) scriviQuaderni(data.settings.quaderni)
    return false
  } catch {
    return false
  }
}

/**
 * The note file of a project, refreshed before it is opened.
 *
 * @param id - the project
 * @returns its path, or null if there is no such project
 */
export function fileQuaderno(id: string): string | null {
  if (!data.settings.quaderni.some((quaderno) => quaderno.id === id)) return null
  allineaQuaderni()
  return percorsoQuaderno(id)
}
