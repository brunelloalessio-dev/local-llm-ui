import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { isInstalled } from '../../../../shared/recommendedModel'
import type { TrialResult, SetupState as Stato, Settings } from '../../../../shared/types'
import { Sheet } from '../common/Sheet'
import { PhoneSetup } from '../phone/PhoneSetup'
import { type Segno, Icona } from './Icona'

/** One row of the checklist: state, texts, an optional button and optional content below. */
type Riga = {
  id: string
  segno: Segno
  titolo: string
  testo: string
  azione?: { nome: string; fai: () => void; forte?: boolean }
  sotto?: ReactNode
}

/**
 * Formats a size in gigabytes, Italian style.
 *
 * @param byte size in bytes
 * @returns the text
 * @example giga(4_700_000_000) // '4,7 GB'
 */
const giga = (byte: number): string => `${(byte / 1e9).toLocaleString('it', { maximumFractionDigits: 1 })} GB`

// Button looks: shared shape, highlighted, outlined.
const bottone = 'shrink-0 rounded-full px-3 py-1.5 text-xs'
const chiaro = `${bottone} tono font-medium`
const bordo = `${bottone} border border-white/20 text-white/80 hover:bg-white/10`

/**
 * The checklist: what is there, what is missing, and the button to fix it.
 * Rows: model server, model, a test answer, web search and phone.
 *
 * ! Only in the window: downloading and installing must not be reachable from the network.
 *
 * @param props.settings current settings
 * @param props.onSettings saves a change to the settings
 * @param props.onClose closes the sheet
 * @returns the sheet with the list
 */
export function Preparazione({
  settings,
  onSettings,
  onClose
}: {
  settings: Settings
  onSettings: (patch: Partial<Settings>) => void
  onClose: () => void
}) {
  const api = window.lume.preparazione!
  const [dati, setDati] = useState<Stato | null>(null)
  const [esito, setEsito] = useState<TrialResult | null>(null)
  const [provando, setProvando] = useState(false)
  const [installo, setInstallo] = useState(false)
  const [controllo, setControllo] = useState(false)
  const [telefono, setTelefono] = useState(false)

  /**
   * Reads the state of the setup. A failed read is ignored: the next round tries again.
   *
   * @param ricontrolla true to check everything again instead of using what is already known
   */
  const leggi = useCallback(
    (ricontrolla = false) =>
      api
        .stato(ricontrolla)
        .then(setDati)
        .catch(() => undefined),
    [api]
  )

  const scarico = dati?.scaricamento
  const scaricando = Boolean(scarico && !scarico.finito && !scarico.errore)

  useEffect(() => {
    void leggi(true)
  }, [leggi])

  // Faster while downloading, so the progress bar moves.
  useEffect(() => {
    const giro = window.setInterval(() => void leggi(), scaricando ? 800 : 3000)
    return () => window.clearInterval(giro)
  }, [leggi, scaricando])

  // With another model the earlier test says nothing any more.
  useEffect(() => setEsito(null), [dati?.modello])

  /** Asks the model for a short answer and keeps the outcome, errors included. */
  async function provaRisposta() {
    setProvando(true)
    setEsito(null)
    try {
      setEsito(await api.prova())
    } catch (error) {
      setEsito({ ok: false, secondi: 0, errore: error instanceof Error ? error.message : String(error) })
    } finally {
      setProvando(false)
      void leggi()
    }
  }

  /**
   * Chooses an installed model, then reads the state again.
   *
   * @param nome model name
   */
  function usa(nome: string) {
    void api.usa(nome).then(() => leggi())
  }

  /**
   * Builds the rows of the checklist from the state. Each row waits for the ones it depends on.
   *
   * @param stato state read from the computer
   * @returns server, model, test, web search and phone rows, in this order
   */
  function righe(stato: Stato): Riga[] {
    const openai = settings.provider === 'openai'
    const acceso = stato.status.online
    const pronto = acceso && stato.status.models.includes(stato.modello)

    const server: Riga = acceso
      ? {
          id: 'server',
          segno: 'ok',
          titolo: openai ? 'Il server del modello risponde' : 'Ollama è acceso',
          testo: openai ? settings.openaiBaseUrl : 'È il programma che fa girare il modello.'
        }
      : openai
        ? { id: 'server', segno: 'manca', titolo: 'Il server del modello non risponde', testo: 'Controlla indirizzo e chiave nelle Impostazioni.' }
        : {
            id: 'server',
            segno: 'manca',
            titolo: 'Ollama non risponde',
            testo: 'È il programma gratuito che fa girare il modello. Scaricalo, installalo, aprilo: questa riga si aggiorna da sola.',
            azione: { nome: 'Scarica Ollama', forte: true, fai: () => void window.lume.openExternal('https://ollama.com/download') }
          }

    const suo = stato.consigliato
    const altri = stato.status.models.filter((nome) => nome !== stato.modello).slice(0, 6)
    const gia = isInstalled(stato.status.models, suo.nome)
    let modello: Riga
    if (scaricando && scarico) {
      const parte = scarico.totale ? Math.round((scarico.fatto / scarico.totale) * 100) : 0
      modello = {
        id: 'modello',
        segno: 'lavoro',
        titolo: 'Scarico il modello',
        testo: scarico.totale ? `${scarico.nome}: ${giga(scarico.fatto)} di ${giga(scarico.totale)}` : `${scarico.nome}: comincio…`,
        azione: { nome: 'Ferma', fai: () => void api.ferma().then(() => leggi()) },
        sotto: (
          <div className="h-1.5 rounded-full bg-white/10" role="progressbar" aria-valuenow={parte} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-1.5 rounded-full bg-[#e7a33a]" style={{ width: `${parte}%` }} />
          </div>
        )
      }
    } else if (pronto) {
      modello = { id: 'modello', segno: 'ok', titolo: 'Modello pronto', testo: stato.modello }
    } else if (!acceso) {
      modello = { id: 'modello', segno: 'attesa', titolo: 'Modello', testo: openai ? 'Prima serve il server.' : 'Prima serve Ollama.' }
    } else {
      const computer = `Questo computer ha ${Math.round(stato.memoriaGb)} GB di memoria${stato.videoGb ? ` e una scheda video da ${Math.round(stato.videoGb)} GB` : ''}`
      modello = {
        id: 'modello',
        segno: 'manca',
        titolo: openai ? 'Modello da scegliere' : 'Manca il modello',
        testo: openai
          ? `Il server non ha «${stato.modello}». Scegline uno qui sotto, o scrivilo nelle Impostazioni.`
          : `${computer}: ti consiglio ${suo.nome}${gia ? ', che hai già.' : `, ${suo.peso} da scaricare.`}`,
        azione: openai
          ? undefined
          : gia
            ? { nome: 'Usa questo', forte: true, fai: () => usa(suo.nome) }
            : { nome: 'Scarica', forte: true, fai: () => void api.scarica(suo.nome).then(() => leggi()) },
        sotto: (
          <>
            {scarico?.errore && <p className="text-xs leading-5 text-red-300">{scarico.errore}</p>}
            {altri.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-white/50">Oppure usa quello che hai:</span>
                {altri.map((nome) => (
                  <button key={nome} type="button" className="rounded-full border border-white/15 px-2 py-0.5 hover:bg-white/10" onClick={() => usa(nome)}>
                    {nome}
                  </button>
                ))}
              </div>
            )}
          </>
        )
      }
    }

    let risposta: Riga
    if (!pronto) risposta = { id: 'prova', segno: 'attesa', titolo: 'Prova di risposta', testo: 'Prima serve il modello.' }
    else if (provando) risposta = { id: 'prova', segno: 'lavoro', titolo: 'Aspetto la risposta…', testo: 'La prima volta può metterci un minuto.' }
    else if (esito?.ok) risposta = { id: 'prova', segno: 'ok', titolo: 'Prova riuscita', testo: `${esito.secondi} ${esito.secondi === 1 ? 'secondo' : 'secondi'}. «${esito.testo}»` }
    else if (esito) {
      risposta = {
        id: 'prova',
        segno: 'manca',
        titolo: 'La prova non è riuscita',
        testo: esito.errore || '',
        azione: { nome: 'Riprova', fai: () => void provaRisposta() }
      }
    } else {
      risposta = {
        id: 'prova',
        segno: 'attesa',
        titolo: 'Prova di risposta',
        testo: 'Controlla che il modello risponda davvero.',
        azione: { nome: 'Prova', forte: true, fai: () => void provaRisposta() }
      }
    }

    const r = stato.ricerca
    let web: Riga
    if (r.inCorso || installo) web = { id: 'web', segno: 'lavoro', titolo: 'Preparo la ricerca web…', testo: 'Può volerci un paio di minuti.' }
    else if (r.stato === 'pronta') web = { id: 'web', segno: 'ok', titolo: 'Ricerca web pronta', testo: 'Il modello può cercare notizie e fatti di oggi.' }
    else if (r.stato === 'manca-python') {
      web = {
        id: 'web',
        segno: 'manca',
        titolo: 'Ricerca web',
        testo: 'Facoltativa. Serve Python 3.10 o più recente: installalo, poi premi Ricontrolla.',
        azione: { nome: 'Scarica Python', fai: () => void window.lume.openExternal('https://www.python.org/downloads/') }
      }
    } else {
      web = {
        id: 'web',
        segno: 'manca',
        titolo: 'Ricerca web',
        testo: r.errore || 'Python c’è, manca la libreria per cercare. La scarico in una cartella a parte.',
        azione: {
          nome: 'Prepara',
          forte: true,
          fai: () => {
            setInstallo(true)
            void api.preparaRicerca().finally(() => {
              setInstallo(false)
              void leggi()
            })
          }
        }
      }
    }

    const cellulare: Riga = {
      id: 'telefono',
      segno: stato.dispositivoVisto ? 'ok' : 'attesa',
      titolo: stato.dispositivoVisto ? 'Un dispositivo si è collegato' : 'Telefono',
      testo: stato.dispositivoVisto ? 'Fioca si usa anche da lì.' : 'Facoltativo: usa Fioca dal telefono, sulla stessa Wi-Fi.',
      azione: { nome: telefono ? 'Chiudi i passi' : 'Collega', fai: () => setTelefono((aperto) => !aperto) },
      sotto: telefono ? <PhoneSetup settings={settings} onSettings={onSettings} /> : undefined
    }

    return [server, modello, risposta, web, cellulare]
  }

  const elenco = dati ? righe(dati) : []
  const aPosto = elenco.filter((riga) => riga.segno === 'ok').length
  const mancano = elenco.length - aPosto
  const sotto = !dati
    ? 'Controllo…'
    : mancano === 0
      ? 'È tutto a posto.'
      : `${aPosto} ${aPosto === 1 ? 'cosa' : 'cose'} a posto, ${mancano} da vedere`

  return (
    <Sheet title="Prepariamo Fioca" subtitle={sotto} onClose={onClose}>
      <ul>
        {elenco.map((riga) => (
          <li key={riga.id} className="border-b border-white/10 py-3 last:border-0">
            <div className="flex items-start gap-3">
              <Icona segno={riga.segno} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white/90">{riga.titolo}</p>
                <p className="selezionabile break-words text-xs leading-5 text-white/55">{riga.testo}</p>
              </div>
              {riga.azione && (
                <button type="button" className={riga.azione.forte ? chiaro : bordo} onClick={riga.azione.fai}>
                  {riga.azione.nome}
                </button>
              )}
            </div>
            {riga.sotto && <div className="mt-2 space-y-2 pl-8">{riga.sotto}</div>}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between gap-2">
        <button
          type="button"
          disabled={controllo}
          className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10 disabled:opacity-40"
          onClick={() => {
            setControllo(true)
            void leggi(true).finally(() => setControllo(false))
          }}
        >
          {controllo ? 'Controllo…' : 'Ricontrolla'}
        </button>
        <button type="button" onClick={onClose} className="tono rounded-full px-4 py-2 text-sm font-medium">
          Comincia a scrivere
        </button>
      </div>
    </Sheet>
  )
}
