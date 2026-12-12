// What the Coding parts of the screen ask for, put in terms of what the app can do.
import type { PersistedState } from '../../../shared/types'
import { setCodingView, type CodingCommands } from '../components/coding/codingState'
import { refreshRepos } from '../components/coding/repoStore'

/** The parts of the app these handlers move. */
type App = {
  setMenu: (open: boolean) => void
  setPendingSearch: (value: string) => void
  setHint: (value: string) => void
  mutate: (run: () => Promise<PersistedState>, follow?: boolean) => Promise<void>
  mergeSnapshot: (snapshot: PersistedState) => void
}

/**
 * Builds the Coding actions.
 *
 * @param app - the setters and actions of the app
 * @returns run a step, open a new coding chat
 */
export function codingHandlers(app: App): CodingCommands {
  return {
    run: async (call) => {
      try {
        const result = await call()
        app.mergeSnapshot(result.state)
        void refreshRepos()
        return result.ok ? '' : result.error || ''
      } catch (error) {
        return error instanceof Error ? error.message : String(error)
      }
    },
    onNewChat: (repoId) => {
      app.setPendingSearch('')
      app.setHint('')
      app.setMenu(false)
      setCodingView(true)
      void app.mutate(() => window.lume.creaChatCoding(repoId), true)
    }
  }
}
