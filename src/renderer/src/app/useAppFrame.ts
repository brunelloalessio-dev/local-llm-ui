import { useFirstTries } from '../components/onboarding/FirstTries'
import { useAppCore } from './useAppCore'
import { applySettings, openSettings, useChatSession } from './useChatSession'
import { useBoundScreen } from './useBoundScreen'

/**
 * The whole screen's state: connection, chats and the slices the parts read.
 * Called once at the top of `App`, before any early return.
 *
 * @returns the core, and the slices when the state has arrived
 */
export function useAppFrame() {
  const core = useAppCore()
  const tries = useFirstTries(core.state?.conversations, core.state?.settings.quaderni)
  /** Opens Settings. */
  const revealSettings = () => openSettings(core)
  /** Saves a settings change and merges the snapshot the server sends back. */
  const saveSettings = (patch: Parameters<typeof applySettings>[0]) => applySettings(patch, core.reply.mergeSnapshot)
  const session = useChatSession(core, revealSettings)
  const screen = useBoundScreen(core, session, { tries, openSettings: revealSettings, applySettings: saveSettings })
  return { core, screen }
}
