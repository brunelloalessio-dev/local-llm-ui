import { useEffect, useState } from 'react'
import { CandelaSpenta } from './CandelaSpenta'
import { InstallButton } from '../phone/InstallButton'
import { Mark } from '../common/Mark'
import { findServer, needsCode, networkPermission, rememberServer, recheckServer } from '../../remoteClient'
import { closeSplash } from '../../splash'

/** Home address of the computer. ! Phone icons already installed rely on it: do not rename. */
const CASA = 'http://lume.local:8787'

/**
 * Says whether this is the public page opened in Safari or on iPhone/iPad, which cannot reach the local network.
 *
 * @returns true only over https on those browsers
 */
function safariSullaPaginaPubblica(): boolean {
  if (location.protocol !== 'https:') return false
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua)) return true
  return /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|CriOS|EdgiOS|FxiOS|Firefox/.test(ua)
}

/**
 * The screen of the web page before it is connected: it looks for the computer on the network
 * and says what is missing (permission, code, computer switched off).
 *
 * @param props.onTrovato called once a computer is found and can be entered
 * @returns the full screen with title, explanation and buttons
 */
export function Accesso({ onTrovato }: { onTrovato: () => void }) {
  const [stato, setStato] = useState<'cerco' | 'chiedi' | 'negato' | 'niente' | 'safari' | 'codice'>(() =>
    safariSullaPaginaPubblica() ? 'safari' : 'cerco'
  )

  // There is already something to read here: remove the startup screen.
  useEffect(() => closeSplash(), [])

  /** Looks for the computer and either enters or says why it cannot. */
  async function cerca() {
    setStato('cerco')
    const url = await findServer()
    if (!url) {
      // A page served by the computer has no permission to ask for: if there is no answer, it is the computer.
      const negato = location.protocol !== 'http:' && (await networkPermission()) === 'denied'
      setStato(negato ? 'negato' : 'niente')
      return
    }
    await entra(url)
  }

  /**
   * Enters the computer at this address, unless it asks for a code.
   *
   * @param url address of the computer that answered
   */
  async function entra(url: string) {
    if (await needsCode(url)) {
      setStato('codice')
      return
    }
    rememberServer(url)
    onTrovato()
  }

  // With the computer off, retry on its own without going back to searching: the screen would flash.
  useEffect(() => {
    if (stato !== 'niente') return
    let qui = true
    let inCorso = false
    /** One quiet attempt; skipped if one is already running or the page is hidden. */
    async function riprova() {
      if (inCorso || document.visibilityState === 'hidden') return
      inCorso = true
      const url = await recheckServer()
      inCorso = false
      if (url && qui) await entra(url)
    }
    const ogni = window.setInterval(() => void riprova(), 5000)
    document.addEventListener('visibilitychange', riprova)
    return () => {
      qui = false
      window.clearInterval(ogni)
      document.removeEventListener('visibilitychange', riprova)
    }
  }, [stato])

  useEffect(() => {
    if (stato === 'safari') return
    // A page served by the computer talks to itself: no permission needed.
    if (location.protocol === 'http:') {
      void cerca()
      return
    }
    let vivo = true
    void networkPermission().then((permesso) => {
      if (!vivo) return
      if (permesso === 'prompt') {
        setStato('chiedi')
        return
      }
      if (permesso === 'denied') {
        setStato('negato')
        return
      }
      void cerca()
    })
    return () => {
      vivo = false
    }
  }, [])

  const cerco = stato === 'cerco'
  const spenta = stato === 'niente'
  // A page that comes from the computer already knows where it is: no answer means off or closed.
  const delComputer = location.protocol === 'http:'

  return (
    <div className="grid h-full place-items-center px-6">
      <div className="accesso-in w-full max-w-md text-center">
        {spenta ? (
          <div className="mx-auto mb-6 grid place-items-center">
            <CandelaSpenta />
          </div>
        ) : (
          <div className="relative mx-auto mb-8 grid h-28 w-28 place-items-center">
            {cerco && (
              <>
                <span className="accesso-scan" />
                <span className="accesso-scan accesso-scan-late" />
              </>
            )}
            <span className={cerco ? 'accesso-flame' : undefined}>
              <Mark size={42} />
            </span>
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">
          {stato === 'cerco'
            ? 'Cerco Fioca su questa rete…'
            : stato === 'safari'
              ? 'Safari non chiede il permesso'
              : stato === 'chiedi'
                ? 'Serve un permesso'
                : stato === 'negato'
                  ? 'Il browser non vede la rete'
                  : stato === 'codice'
                    ? 'Serve il link dal computer'
                    : delComputer
                      ? 'Fioca non si raggiunge'
                      : 'Fioca non è su questa rete'}
        </h1>
        <p className="mt-3 text-sm leading-6 text-white/50">
          {stato === 'cerco'
            ? 'Controllo questo computer e gli altri sulla stessa rete.'
            : stato === 'safari'
              ? 'Da questa pagina iPhone e Safari non vedono il tuo computer. Sulla stessa Wi-Fi apri l’indirizzo di casa e, da Condividi, scegli «Aggiungi a Home».'
              : stato === 'chiedi'
                ? 'Il browser deve poter vedere i computer di casa. Si chiede una volta sola.'
                : stato === 'negato'
                  ? 'Nelle impostazioni del sito consenti la rete locale, poi cerca di nuovo.'
                  : stato === 'codice'
                    ? 'Sul computer, in Impostazioni, copia il link e aprilo qui. Senza quel link la chat non si apre.'
                    : delComputer
                      ? 'Il computer è spento o Fioca è chiusa. Si ricollega da sola, sulla stessa Wi-Fi.'
                      : 'Apri Fioca sul computer, resta sulla stessa rete Wi-Fi, poi riprova. Da fuori casa non si collega.'}
        </p>
        {stato === 'safari' && (
          <a href={CASA} className="tono mt-5 inline-block rounded-full px-4 py-2 text-sm font-medium">
            Apri Fioca
          </a>
        )}
        {stato !== 'cerco' && stato !== 'safari' && (
          <button
            type="button"
            onClick={() => void cerca()}
            className="tono mt-5 rounded-full px-4 py-2 text-sm font-medium"
          >
            {stato === 'chiedi' ? 'Consenti e collega' : spenta && delComputer ? 'Riprova' : 'Cerca di nuovo'}
          </button>
        )}
        <InstallButton className="mt-4 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80" />
        {stato !== 'cerco' && (
          <p className="mt-4 text-xs text-white/35">
            <a href={CASA} className="underline decoration-white/20 underline-offset-2">
              lume.local:8787
            </a>
          </p>
        )}
      </div>
    </div>
  )
}
