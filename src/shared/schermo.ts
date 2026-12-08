import type { PersistedState } from './types'

/**
 * Every screen stays on the chat it is looking at: the one «open» on the computer may
 * have been chosen by another device. If its own is gone, the computer's one applies.
 *
 * @param snapshot State received from the computer.
 * @param id Chat this screen is showing.
 * @returns The state with that chat as active, when it still exists.
 */
export function restaSu(snapshot: PersistedState, id: string | null | undefined): PersistedState {
  if (!id || snapshot.activeId === id || !snapshot.conversations.some((item) => item.id === id)) return snapshot
  return { ...snapshot, activeId: id }
}
