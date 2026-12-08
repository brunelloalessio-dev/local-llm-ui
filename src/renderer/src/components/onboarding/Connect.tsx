import { useEffect, useState } from 'react'
import { UnlitCandle } from './UnlitCandle'
import { InstallButton } from '../phone/InstallButton'
import { Mark } from '../common/Mark'
import { findServer, needsCode, networkPermission, rememberServer, recheckServer } from '../../remoteClient'
import { closeSplash } from '../../splash'

/** Home address of the computer. ! Phone icons already installed rely on it: do not rename. */
const HOME_ADDRESS = 'http://lume.local:8787'

/**
 * Says whether this is the public page opened in Safari or on iPhone/iPad, which cannot reach the local network.
 *
 * @returns true only over https on those browsers
 */
function safariOnPublicPage(): boolean {
  if (location.protocol !== 'https:') return false
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua)) return true
  return /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|CriOS|EdgiOS|FxiOS|Firefox/.test(ua)
}

/**
 * The screen of the web page before it is connected: it looks for the computer on the network
 * and says what is missing (permission, code, computer switched off).
 *
 * @param props.onFound called once a computer is found and can be entered
 * @returns the full screen with title, explanation and buttons
 */
export function Connect({ onFound }: { onFound: () => void }) {
  const [phase, setPhase] = useState<'cerco' | 'chiedi' | 'negato' | 'niente' | 'safari' | 'codice'>(() =>
    safariOnPublicPage() ? 'safari' : 'cerco'
  )

  // There is already something to read here: remove the startup screen.
  useEffect(() => closeSplash(), [])

  /** Looks for the computer and either enters or says why it cannot. */
  async function search() {
    setPhase('cerco')
    const url = await findServer()
    if (!url) {
      // A page served by the computer has no permission to ask for: if there is no answer, it is the computer.
      const denied = location.protocol !== 'http:' && (await networkPermission()) === 'denied'
      setPhase(denied ? 'negato' : 'niente')
      return
    }
    await enter(url)
  }

  /**
   * Enters the computer at this address, unless it asks for a code.
   *
   * @param url address of the computer that answered
   */
  async function enter(url: string) {
    if (await needsCode(url)) {
      setPhase('codice')
      return
    }
    rememberServer(url)
    onFound()
  }

  // With the computer off, retry on its own without going back to searching: the screen would flash.
  useEffect(() => {
    if (phase !== 'niente') return
    let mounted = true
    let busy = false
    /** One quiet attempt; skipped if one is already running or the page is hidden. */
    async function retry() {
      if (busy || document.visibilityState === 'hidden') return
      busy = true
      const url = await recheckServer()
      busy = false
      if (url && mounted) await enter(url)
    }
    const timer = window.setInterval(() => void retry(), 5000)
    document.addEventListener('visibilitychange', retry)
    return () => {
      mounted = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', retry)
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- restarts only when the phase changes
  }, [phase])

  useEffect(() => {
    if (phase === 'safari') return
    // A page served by the computer talks to itself: no permission needed.
    if (location.protocol === 'http:') {
      void search()
      return
    }
    let alive = true
    void networkPermission().then((permission) => {
      if (!alive) return
      if (permission === 'prompt') {
        setPhase('chiedi')
        return
      }
      if (permission === 'denied') {
        setPhase('negato')
        return
      }
      void search()
    })
    return () => {
      alive = false
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- to review: reads search and phase
  }, [])

  const searching = phase === 'cerco'
  const unlit = phase === 'niente'
  // A page that comes from the computer already knows where it is: no answer means off or closed.
  const fromComputer = location.protocol === 'http:'

  return (
    <div className="grid h-full place-items-center px-6">
      <div className="accesso-in w-full max-w-md text-center">
        {unlit ? (
          <div className="mx-auto mb-6 grid place-items-center">
            <UnlitCandle />
          </div>
        ) : (
          <div className="relative mx-auto mb-8 grid h-28 w-28 place-items-center">
            {searching && (
              <>
                <span className="accesso-scan" />
                <span className="accesso-scan accesso-scan-late" />
              </>
            )}
            <span className={searching ? 'accesso-flame' : undefined}>
              <Mark size={42} />
            </span>
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">
          {phase === 'cerco'
            ? 'Cerco Fioca su questa rete…'
            : phase === 'safari'
              ? 'Safari non chiede il permesso'
              : phase === 'chiedi'
                ? 'Serve un permesso'
                : phase === 'negato'
                  ? 'Il browser non vede la rete'
                  : phase === 'codice'
                    ? 'Serve il link dal computer'
                    : fromComputer
                      ? 'Fioca non si raggiunge'
                      : 'Fioca non è su questa rete'}
        </h1>
        <p className="mt-3 text-sm leading-6 text-white/50">
          {phase === 'cerco'
            ? 'Controllo questo computer e gli altri sulla stessa rete.'
            : phase === 'safari'
              ? 'Da questa pagina iPhone e Safari non vedono il tuo computer. Sulla stessa Wi-Fi apri l’indirizzo di casa e, da Condividi, scegli «Aggiungi a Home».'
              : phase === 'chiedi'
                ? 'Il browser deve poter vedere i computer di casa. Si chiede una volta sola.'
                : phase === 'negato'
                  ? 'Nelle impostazioni del sito consenti la rete locale, poi cerca di nuovo.'
                  : phase === 'codice'
                    ? 'Sul computer, in Impostazioni, copia il link e aprilo qui. Senza quel link la chat non si apre.'
                    : fromComputer
                      ? 'Il computer è spento o Fioca è chiusa. Si ricollega da sola, sulla stessa Wi-Fi.'
                      : 'Apri Fioca sul computer, resta sulla stessa rete Wi-Fi, poi riprova. Da fuori casa non si collega.'}
        </p>
        {phase === 'safari' && (
          <a href={HOME_ADDRESS} className="tono mt-5 inline-block rounded-full px-4 py-2 text-sm font-medium">
            Apri Fioca
          </a>
        )}
        {phase !== 'cerco' && phase !== 'safari' && (
          <button
            type="button"
            onClick={() => void search()}
            className="tono mt-5 rounded-full px-4 py-2 text-sm font-medium"
          >
            {phase === 'chiedi' ? 'Consenti e collega' : unlit && fromComputer ? 'Riprova' : 'Cerca di nuovo'}
          </button>
        )}
        <InstallButton className="mt-4 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80" />
        {phase !== 'cerco' && (
          <p className="mt-4 text-xs text-white/35">
            <a href={HOME_ADDRESS} className="underline decoration-white/20 underline-offset-2">
              lume.local:8787
            </a>
          </p>
        )}
      </div>
    </div>
  )
}
