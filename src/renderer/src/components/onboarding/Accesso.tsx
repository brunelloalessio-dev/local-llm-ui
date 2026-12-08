import { useEffect, useState } from 'react'
import { CandelaSpenta } from './CandelaSpenta'
import { Installa } from '../phone/Installa'
import { Mark } from '../common/Mark'
import { cercaServer, chiedeCodice, permessoRete, ricordaServer, ripassaServer } from '../../remoteClient'
import { chiudiAvvio } from '../../avvio'

const CASA = 'http://lume.local:8787'

function safariSullaPaginaPubblica(): boolean {
  if (location.protocol !== 'https:') return false
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua)) return true
  return /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|CriOS|EdgiOS|FxiOS|Firefox/.test(ua)
}

export function MacAssente({
  riprovo,
  attesa,
  onRiprova
}: {
  riprovo: boolean
  attesa?: boolean
  onRiprova: () => void
}) {
  return (
    <div className="grid h-full place-items-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-6 grid place-items-center">
          <CandelaSpenta />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{riprovo ? 'Cerco il computer…' : 'Fioca non si raggiunge'}</h1>
        <p className="mt-3 text-sm leading-6 text-white/50">
          {attesa
            ? 'Il messaggio resta qui e parte da solo appena il computer risponde. Fioca deve essere aperta, sulla stessa Wi-Fi.'
            : 'Il computer è spento o Fioca è chiusa. Si ricollega da sola, sulla stessa Wi-Fi.'}
        </p>
        <button
          type="button"
          onClick={onRiprova}
          disabled={riprovo}
          className="tono mt-5 rounded-full px-4 py-2 text-sm font-medium disabled:opacity-40"
        >
          Riprova
        </button>
      </div>
    </div>
  )
}

export function Accesso({ onTrovato }: { onTrovato: () => void }) {
  const [stato, setStato] = useState<'cerco' | 'chiedi' | 'negato' | 'niente' | 'safari' | 'codice'>(() =>
    safariSullaPaginaPubblica() ? 'safari' : 'cerco'
  )

  // Qui c'è già qualcosa da leggere: la schermata di avvio si toglie.
  useEffect(() => chiudiAvvio(), [])

  async function cerca() {
    setStato('cerco')
    const url = await cercaServer()
    if (!url) {
      // La pagina servita dal computer non ha permessi da chiedere: se non risponde, è lui.
      const negato = location.protocol !== 'http:' && (await permessoRete()) === 'denied'
      setStato(negato ? 'negato' : 'niente')
      return
    }
    await entra(url)
  }

  async function entra(url: string) {
    if (await chiedeCodice(url)) {
      setStato('codice')
      return
    }
    ricordaServer(url)
    onTrovato()
  }

  // A computer spento si riprova da soli, senza tornare a «Cerco…»: la schermata lampeggerebbe.
  useEffect(() => {
    if (stato !== 'niente') return
    let qui = true
    let inCorso = false
    async function riprova() {
      if (inCorso || document.visibilityState === 'hidden') return
      inCorso = true
      const url = await ripassaServer()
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
    // La pagina servita dal Mac parla con se stessa: non serve nessun permesso.
    if (location.protocol === 'http:') {
      void cerca()
      return
    }
    let vivo = true
    void permessoRete().then((permesso) => {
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
  // La pagina che arriva dal computer sa già dov'è: se non risponde, è spento o chiuso.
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
        <Installa className="mt-4 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80" />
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
