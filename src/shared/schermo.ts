import type { PersistedState } from './types'

/**
 * Ogni schermo resta sulla chat che sta guardando: quella «aperta» sul computer
 * può averla scelta un altro dispositivo. Se la propria non c'è più, vale la sua.
 */
export function restaSu(snapshot: PersistedState, id: string | null | undefined): PersistedState {
  if (!id || snapshot.activeId === id || !snapshot.conversations.some((item) => item.id === id)) return snapshot
  return { ...snapshot, activeId: id }
}
