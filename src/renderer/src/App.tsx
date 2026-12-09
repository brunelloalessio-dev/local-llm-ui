import { TESTI } from '../../shared/lingue/index'
import { AppFrameContext } from './app/appFrame'
import { AppShell } from './app/AppShell'
import { useAppFrame } from './app/useAppFrame'
import { ServerUnreachable } from './components/onboarding/ServerUnreachable'
import { LanguageContext } from './language'

/**
 * The whole screen once access is settled: the sidebar, the chat and what opens over them.
 * It holds the state shared by those parts; the logic lives in the hooks of `app/`.
 * With no props. Shows a waiting line while loading, and `ServerUnreachable` if a browser loses the computer.
 *
 * @returns the screen, the waiting line, or the unreachable notice
 */
export default function App() {
  const { core, screen } = useAppFrame()
  if (core.disconnected && window.lume.kind === 'remote') {
    return (
      <LanguageContext.Provider value={screen.language}>
        <ServerUnreachable
          retrying={core.connection.retrying}
          waiting={core.composer.waiting}
          onRetry={() => void core.connection.retryServer()}
        />
      </LanguageContext.Provider>
    )
  }
  if (!screen.ready) {
    return (
      <div className="grid h-full place-items-center text-sm text-white/50">
        {TESTI[screen.language].access.opening}
      </div>
    )
  }
  return (
    <AppFrameContext.Provider value={screen}>
      <AppShell />
    </AppFrameContext.Provider>
  )
}
