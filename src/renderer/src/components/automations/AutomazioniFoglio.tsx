import { useEffect, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import {
  nomeGiorno,
  pronteDaMostrare,
  prossimaVolta,
  quandoRipete,
  rigaPronta,
  SETTIMANA,
  ultimaVolta,
  type Automazione,
  type GiaPronta
} from '../../../../shared/automazioni'
import { progettiDi } from '../../../../shared/quaderni'
import {
  MODES,
  type AutomazioneRisultato,
  type Mode,
  type PersistedState,
  type Quaderno
} from '../../../../shared/types'
import { nuovoId } from '../../nuovoId'
import { Foglio } from '../common/Foglio'
import { Scelta } from '../common/Scelta'
import { Riga } from './Riga'

type Bozza = Pick<Automazione, 'id' | 'nome' | 'richiesta' | 'ora' | 'giorni' | 'quadernoId' | 'webSearch' | 'mode' | 'attiva'>

const nuova = (): Bozza => ({
  id: nuovoId(),
  nome: '',
  richiesta: '',
  ora: '12:30',
  giorni: [0, 1, 2, 3, 4, 5, 6],
  quadernoId: '',
  webSearch: true,
  mode: 'chat',
  attiva: true
})

/** Solo quello che si scrive nel foglio: `dal` ed `esito` li tiene il computer. */
const bozzaDi = ({ id, nome, richiesta, ora, giorni, quadernoId, webSearch, mode, attiva }: Automazione): Bozza => ({
  id,
  nome,
  richiesta,
  ora,
  giorni,
  quadernoId,
  webSearch,
  mode,
  attiva
})

/** Le richieste che partono da sole: una candela ciascuna, accesa o spenta. */
export function AutomazioniFoglio({
  automazioni,
  quaderni,
  soloGuardare,
  occupata,
  onStato,
  onApri,
  onClose
}: {
  automazioni: Automazione[]
  quaderni: Quaderno[]
  /** Dal telefono senza codice si guarda e si prova, ma non si cambia. */
  soloGuardare: boolean
  occupata: boolean
  onStato: (state: PersistedState) => void
  /** Apre la chat in cui «Prova ora» sta scrivendo. */
  onApri: (chatId: string, state: PersistedState) => void
  onClose: () => void
}) {
  const [bozza, setBozza] = useState<Bozza | null>(null)
  const [errore, setErrore] = useState('')
  const [, setMinuto] = useState(0)

  // «Oggi» e «Domani» cambiano con l'ora anche a foglio aperto.
  useEffect(() => {
    const timer = window.setInterval(() => setMinuto((n) => n + 1), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  async function chiedi(operazione: () => Promise<AutomazioneRisultato>): Promise<AutomazioneRisultato | null> {
    setErrore('')
    try {
      const esito = await operazione()
      onStato(esito.state)
      if (esito.ok) return esito
      setErrore(esito.errore || 'Non è riuscito.')
    } catch (error) {
      setErrore(error instanceof Error ? error.message : 'Non raggiungo il computer.')
    }
    return null
  }

  function apri(prossima: Bozza | null) {
    setErrore('')
    setBozza(prossima)
  }

  const cambiaCandela = (automazione: GiaPronta) =>
    void chiedi(() => window.lume.salvaAutomazione({ ...automazione, attiva: !automazione.attiva }))

  if (!bozza) {
    const adesso = new Date()
    // Chi può solo guardare non le potrebbe accendere.
    const pronte = soloGuardare ? [] : pronteDaMostrare(automazioni)
    return (
      <Foglio titolo="Automazioni" sotto="Partono con il computer acceso e Fioca aperta." onClose={onClose}>
        <div className="space-y-2 text-sm">
          {!automazioni.length && <p className="py-3 text-white/55">Nessuna automazione, per ora.</p>}
          <ul className="space-y-2">
            {/* Un elenco solo: così una pronta, appena accesa, resta la stessa riga. */}
            {[
              ...automazioni.map((automazione) => (
                <Riga
                  key={automazione.id}
                  automazione={automazione}
                  sotto={
                    automazione.attiva
                      ? `${prossimaVolta(automazione, adesso)} · ${quandoRipete(automazione.giorni).toLocaleLowerCase('it')}`
                      : 'Spenta'
                  }
                  soloGuardare={soloGuardare}
                  onCandela={() => cambiaCandela(automazione)}
                  onApri={() => apri(bozzaDi(automazione))}
                />
              )),
              ...pronte.map((pronta) => (
                <Riga
                  key={pronta.id}
                  pronta
                  automazione={pronta}
                  sotto={rigaPronta(pronta)}
                  soloGuardare={soloGuardare}
                  onCandela={() => cambiaCandela(pronta)}
                  // Salvando dal foglio nasce accesa, come ogni automazione nuova.
                  onApri={() => apri({ ...pronta, attiva: true })}
                />
              ))
            ]}
          </ul>
          {errore && <p className="text-xs leading-5 text-red-300">{errore}</p>}
          {soloGuardare ? (
            <p className="pt-1 text-xs leading-5 text-white/50">
              Per cambiarle da qui, accendi il codice d’accesso nelle Impostazioni del computer.
            </p>
          ) : (
            <button type="button" onClick={() => apri(nuova())} className="tono press w-full rounded-full py-2.5 font-medium">
              Accendine una nuova
            </button>
          )}
        </div>
      </Foglio>
    )
  }

  const salvata = automazioni.find((automazione) => automazione.id === bozza.id)
  const cambiata =
    !salvata || (Object.keys(bozza) as (keyof Bozza)[]).some((campo) => String(bozza[campo]) !== String(salvata[campo]))
  const progetti = progettiDi(quaderni)
  // L'avviso parlava di com'era prima: appena si tocca un campo se ne va.
  const metti = <C extends keyof Bozza>(campo: C, valore: Bozza[C]) => {
    setErrore('')
    setBozza({ ...bozza, [campo]: valore })
  }
  const completa = bozza.nome.trim() && bozza.richiesta.trim() && bozza.ora && bozza.giorni.length

  async function salva(): Promise<boolean> {
    if (!completa) {
      setErrore('Servono un nome, la richiesta, l’ora e almeno un giorno.')
      return false
    }
    return Boolean(await chiedi(() => window.lume.salvaAutomazione(bozza!)))
  }

  async function prova() {
    // Si prova quello che si legge: prima si salva, se è cambiato qualcosa.
    if (!soloGuardare && cambiata && !(await salva())) return
    const esito = await chiedi(() => window.lume.provaAutomazione(bozza!.id))
    if (esito?.chatId) onApri(esito.chatId, esito.state)
  }

  return (
    <Foglio titolo={salvata ? salvata.nome : 'Nuova automazione'} onClose={onClose}>
      <form
        noValidate
        className="space-y-3 text-sm"
        onSubmit={(event) => {
          event.preventDefault()
          void salva().then((bene) => bene && apri(null))
        }}
      >
        <button type="button" onClick={() => apri(null)} className="-ml-1 flex items-center gap-1 text-white/60 hover:text-white">
          <ChevronLeft size={16} aria-hidden="true" />
          Tutte
        </button>
        <fieldset disabled={soloGuardare} className="space-y-3 disabled:opacity-60">
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">Nome</span>
            <input
              value={bozza.nome}
              maxLength={40}
              placeholder="Per esempio: Notizie a pranzo"
              onChange={(event) => metti('nome', event.target.value)}
              className="field"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">Cosa deve chiedere</span>
            <textarea
              value={bozza.richiesta}
              maxLength={4000}
              rows={4}
              placeholder="Per esempio: dimmi le notizie di oggi in poche righe."
              onChange={(event) => metti('richiesta', event.target.value)}
              className="field resize-y"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">A che ora</span>
            <input type="time" value={bozza.ora} onChange={(event) => metti('ora', event.target.value)} className="field w-32" />
          </label>
          <div>
            <span className="mb-1 block text-xs text-white/50">In quali giorni</span>
            <div className="flex gap-1.5">
              {SETTIMANA.map((giorno) => {
                const scelto = bozza.giorni.includes(giorno)
                return (
                  <button
                    key={giorno}
                    type="button"
                    aria-pressed={scelto}
                    aria-label={nomeGiorno(giorno)}
                    title={nomeGiorno(giorno)}
                    onClick={() =>
                      metti(
                        'giorni',
                        // In ordine, come li salva il computer: così il confronto con quella salvata torna.
                        [0, 1, 2, 3, 4, 5, 6].filter((g) => (g === giorno ? !scelto : bozza.giorni.includes(g)))
                      )
                    }
                    className={`h-9 w-9 rounded-full text-xs uppercase ${scelto ? 'tono font-semibold' : 'bg-white/[0.07] text-white/55'}`}
                  >
                    {nomeGiorno(giorno).charAt(0)}
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <span className="mb-1 block text-xs text-white/50">Tipo di risposta</span>
            <Scelta
              larga
              label="Tipo di risposta"
              value={bozza.mode}
              onChange={(id) => metti('mode', id as Mode)}
              voci={MODES.map((modo): [string, string] => [modo.id, modo.label])}
            />
          </div>
          {progetti.length > 0 && (
            <div>
              <span className="mb-1 block text-xs text-white/50">Progetto</span>
              <Scelta
                larga
                label="Progetto"
                value={progetti.some((progetto) => progetto.id === bozza.quadernoId) ? bozza.quadernoId : ''}
                onChange={(id) => metti('quadernoId', id)}
                voci={[['', 'Nessuno'], ...progetti.map((progetto): [string, string] => [progetto.id, progetto.nome])]}
              />
            </div>
          )}
          <label className="flex items-center gap-2 text-white/80">
            <input type="checkbox" checked={bozza.webSearch} onChange={(event) => metti('webSearch', event.target.checked)} />
            Cerca in rete
          </label>
        </fieldset>
        {errore && <p className="text-xs leading-5 text-red-300">{errore}</p>}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!soloGuardare && (
            <button type="submit" className="tono press rounded-full px-5 py-2 font-medium">
              Salva
            </button>
          )}
          <button
            type="button"
            disabled={occupata}
            title={occupata ? 'Aspetta che finisca la risposta.' : undefined}
            onClick={() => void prova()}
            className="press rounded-full border border-white/20 px-4 py-2 hover:bg-white/10 disabled:opacity-40"
          >
            {!soloGuardare && cambiata ? 'Salva e prova' : 'Prova ora'}
          </button>
          {!soloGuardare && salvata && (
            <button
              type="button"
              onClick={() => {
                if (!window.confirm(`Eliminare «${salvata.nome}»? Le chat già preparate restano.`)) return
                void chiedi(() => window.lume.eliminaAutomazione(salvata.id)).then((esito) => esito && apri(null))
              }}
              className="ml-auto rounded-full px-3 py-2 text-red-300 hover:bg-white/10"
            >
              Elimina
            </button>
          )}
        </div>
        {salvata && <p className="text-xs text-white/45">{ultimaVolta(salvata, new Date())}</p>}
      </form>
    </Foglio>
  )
}
