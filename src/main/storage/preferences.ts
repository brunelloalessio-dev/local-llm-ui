import { leggiNoteDaFile, mancaQualcheFile, percorsoQuaderno, scriviQuaderni } from '../quaderniFile'
import { quadernoBase } from '../../shared/quaderni'
import type { Settings } from '../../shared/types'
import { pythonAccettato, clampSettings } from './settings'
import { data } from './state'
import { persist } from './disk'
import { cambiaDigest } from './automations'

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
  // Le Impostazioni rimandano tutti i campi: solo un valore diverso tocca l'automazione.
  if (data.settings.digestOra !== digestPrima) cambiaDigest(data.settings.digestOra, adesso)
  for (const conversation of data.conversations) {
    // Le chat di un progetto eliminato restano, fuori dalle cartelle.
    if (!conversation.quadernoId || !data.settings.quaderni.some((quaderno) => quaderno.id === conversation.quadernoId)) {
      conversation.quadernoId = quadernoBase(data.settings.quaderni).id
    }
  }
  try {
    scriviQuaderni(data.settings.quaderni)
  } catch {
    /* la nota resta in dati.json anche se il file non si scrive */
  }
  persist()
  return data.settings
}

/** Rilegge i file Markdown. Li crea se mancano. */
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

export function fileQuaderno(id: string): string | null {
  if (!data.settings.quaderni.some((quaderno) => quaderno.id === id)) return null
  allineaQuaderni()
  return percorsoQuaderno(id)
}
