import { Brain, ChevronRight, Cpu, Database, SlidersHorizontal, Smartphone } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { linguaDa, LINGUE, TESTI, type SceltaLingua } from '../../../shared/lingue/index'
import { nomeDiPython } from '../../../shared/python'
import { quadernoBase } from '../../../shared/quaderni'
import type { PersistedState, Quaderno, RemoteInfo, Settings } from '../../../shared/types'
import { Scelta } from './Scelta'
import { QRImpostazioni } from './Telefono'

const SCHEDE = [
  ['generali', SlidersHorizontal],
  ['modello', Cpu],
  ['memoria', Brain],
  ['telefono', Smartphone],
  ['dati', Database]
] as const

type Scheda = (typeof SCHEDE)[number][0]

export function SettingsModal({
  initial,
  onClose,
  onSave,
  onImported,
  onControlla
}: {
  initial: Settings
  onClose: () => void
  onSave: (settings: Partial<Settings>) => void
  onImported: (state: PersistedState) => void
  /** Solo sul computer: apre la lista di controllo. */
  onControlla?: () => void
}) {
  const [form, setForm] = useState(initial)
  const [scheda, setScheda] = useState<Scheda>('generali')
  const corpo = useRef<HTMLDivElement>(null)
  const [digestAllApertura] = useState(initial.digestOra)
  const [archivioErrore, setArchivioErrore] = useState('')
  const [archivioOk, setArchivioOk] = useState('')
  const [fileMsg, setFileMsg] = useState('')
  const [pythonMsg, setPythonMsg] = useState('')
  const [link, setLink] = useState('')
  const [rete, setRete] = useState<RemoteInfo | null>(null)
  const [erroreRete, setErroreRete] = useState('')
  const [copiato, setCopiato] = useState(false)
  const sulMac = window.lume.kind !== 'remote'
  // Il digest è un'automazione: da fuori si cambia solo con il codice.
  const digestChiuso = !sulMac && !initial.richiediCodice
  const importaFile = useRef<HTMLInputElement>(null)
  const [tirata, setTirata] = useState(0)
  const [trascinando, setTrascinando] = useState(false)
  const panel = useRef<HTMLFormElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!sulMac || !window.lume.remoteInfo) return
    void window.lume.remoteInfo().then((info) => {
      setRete(info)
      setLink(initial.richiediCodice ? info.lanLink || '' : '')
      setErroreRete(info.errore || '')
    })
  }, [sulMac, initial.richiediCodice])

  useEffect(() => {
    const handle = panel.current?.querySelector('.sheet-handle')
    if (!handle) return
    let startY = 0
    let active = false
    let last = 0
    const down = (event: Event) => {
      const touch = (event as TouchEvent).touches[0]
      if (!touch) return
      startY = touch.clientY
      active = true
      last = 0
    }
    const move = (event: Event) => {
      if (!active) return
      const touch = (event as TouchEvent).touches[0]
      if (!touch) return
      const dy = Math.max(0, touch.clientY - startY)
      if (dy > 4) event.preventDefault()
      last = dy
      setTirata(dy)
      setTrascinando(true)
    }
    const up = () => {
      if (!active) return
      active = false
      setTrascinando(false)
      if (last > 90) closeRef.current()
      else setTirata(0)
    }
    handle.addEventListener('touchstart', down, { passive: true })
    handle.addEventListener('touchmove', move, { passive: false })
    handle.addEventListener('touchend', up)
    handle.addEventListener('touchcancel', up)
    return () => {
      handle.removeEventListener('touchstart', down)
      handle.removeEventListener('touchmove', move)
      handle.removeEventListener('touchend', up)
      handle.removeEventListener('touchcancel', up)
    }
  }, [])

  useEffect(() => {
    corpo.current?.scrollTo(0, 0)
  }, [scheda])

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const attivo = quadernoBase(form.quaderni)
  const testi = TESTI[linguaDa(form.lingua, navigator.language)]

  function scriviQuaderno(patch: Partial<Quaderno>) {
    setForm((current) => {
      const id = quadernoBase(current.quaderni).id
      const quaderni = current.quaderni.map((quaderno) => (quaderno.id === id ? { ...quaderno, ...patch } : quaderno))
      return { ...current, quaderni, quadernoId: id, nota: quadernoBase(quaderni).nota }
    })
  }

  async function scaricaArchivio() {
    setArchivioErrore('')
    setArchivioOk('')
    try {
      const file = await window.lume.leggiArchivio()
      const result = await window.lume.salvaFile('lume-archivio', JSON.stringify(file, null, 2))
      if (result.canceled) return
      setArchivioOk(result.path ? `Copia salvata.` : 'Copia pronta.')
    } catch (error) {
      setArchivioErrore(error instanceof Error ? error.message : 'Non riesco a fare la copia.')
    }
  }

  async function rimettiArchivio(file: File) {
    setArchivioErrore('')
    setArchivioOk('')
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      setArchivioErrore('Questo file non si legge.')
      return
    }
    if (
      !window.confirm(
        'Questa copia sostituisce le chat e i quaderni che hai adesso. Le impostazioni del modello restano.\n\nPrima Fioca salva quelli di adesso nella cartella delle copie.'
      )
    )
      return
    try {
      const result = await window.lume.importaArchivio(parsed)
      if (!result.ok) {
        setArchivioErrore(result.errore || 'Non riesco a rimettere la copia.')
        return
      }
      const mancano = chatNonTornate(result.scartate || 0, result.scadute || 0, form.retentionDays)
      if (mancano) window.alert(mancano)
      onImported(result.state)
    } catch (error) {
      setArchivioErrore(error instanceof Error ? error.message : 'Non riesco a rimettere la copia.')
    }
  }

  return (
    <div className="sheet-shade fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6" onMouseDown={onClose}>
      <form
        ref={panel}
        className={`sheet-panel app-no-drag flex h-[min(640px,92dvh)] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#141414] shadow-2xl sm:rounded-2xl ${trascinando ? 'is-dragging' : ''}`}
        style={tirata > 0 ? { transform: `translateY(${tirata}px)` } : undefined}
        onMouseDown={(event) => event.stopPropagation()}
        onInvalidCapture={(event) => {
          // Un campo sbagliato in una scheda chiusa fermerebbe «Salva» senza dire niente.
          const campo = event.target as HTMLInputElement
          const dove = campo.closest<HTMLElement>('[data-scheda]')?.dataset.scheda as Scheda | undefined
          if (!dove || dove === scheda) return
          setScheda(dove)
          requestAnimationFrame(() => campo.reportValidity())
        }}
        onSubmit={(event) => {
          event.preventDefault()
          const pythonPath = (form.pythonPath || '').trim()
          if (sulMac && pythonPath && !nomeDiPython(pythonPath)) {
            setPythonMsg('Il file deve chiamarsi python o python3 (su Windows python.exe).')
            setScheda('modello')
            return
          }
          setPythonMsg('')
          // Il digest si manda solo se toccato: intanto può averlo cambiato un altro dispositivo.
          const { digestOra, ...resto } = form
          onSave({
            ...resto,
            ...(digestOra === digestAllApertura ? {} : { digestOra }),
            ollamaUrl: (form.ollamaUrl || '').trim(),
            openaiBaseUrl: (form.openaiBaseUrl || '').trim(),
            apiKey: (form.apiKey || '').trim(),
            defaultModel: form.defaultModel.trim(),
            pythonPath,
            numCtx: Number(form.numCtx),
            temperature: Number(form.temperature),
            maxResults: Number(form.maxResults),
            retentionDays: Number(form.retentionDays),
            quaderni: form.quaderni,
            quadernoId: attivo.id,
            nota: (attivo?.nota || '').trim()
          })
        }}
      >
        <div className="sheet-handle mx-auto h-6 w-full shrink-0 sm:hidden" aria-hidden="true">
          <span className="mx-auto mt-2 block h-1 w-10 rounded-full bg-white/25" />
        </div>
        <div className="flex shrink-0 items-center justify-between px-5 pb-3 sm:pt-4">
          <h2 className="text-lg font-semibold">Impostazioni</h2>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-sm text-white/60 hover:bg-white/10" aria-label="Chiudi">
            Chiudi
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 sm:flex-row">
          <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 p-2 sm:w-44 sm:flex-col sm:border-b-0 sm:border-r sm:p-3">
            {SCHEDE.map(([id, Icona]) => (
              <button
                key={id}
                type="button"
                onClick={() => setScheda(id)}
                aria-current={scheda === id ? 'page' : undefined}
                className={`flex flex-auto shrink-0 items-center justify-center gap-2 rounded-lg px-1.5 py-2 text-[13px] sm:flex-none sm:justify-start sm:px-3 sm:text-sm ${scheda === id ? 'bg-white/10 text-white' : 'text-white/55 hover:bg-white/5'}`}
              >
                <Icona size={16} className="hidden sm:block" aria-hidden="true" />
                {testi.impostazioni[id]}
              </button>
            ))}
          </nav>
          <div ref={corpo} className="min-w-0 flex-1 overflow-y-auto p-4 text-sm">
            <Pannello id="generali" scelta={scheda}>
              <Gruppo>
                {/* Per prima, e col nome in due lingue: chi non legge l'italiano la deve trovare. */}
                <Riga nome="Lingua · Language" nota={testi.lingua.spiegazione}>
                  <Scelta
                    label="Lingua"
                    value={form.lingua}
                    onChange={(id) => set('lingua', id as SceltaLingua)}
                    voci={[['auto', testi.lingua.automatica], ...LINGUE.map((lingua): [string, string] => [lingua, TESTI[lingua].nome])]}
                  />
                </Riga>
                {sulMac && (
                  <Levetta
                    nome="Apri Fioca all’accensione"
                    nota="Dopo un riavvio il telefono la trova e il digest parte senza aprirla a mano."
                    checked={Boolean(form.apriAllAvvio)}
                    onChange={(acceso) => set('apriAllAvvio', acceso)}
                  />
                )}
                <Levetta
                  nome="Ragiona prima di rispondere"
                  nota="Risposte più curate ma più lente. È lo stesso tasto «Ragiona» sotto il messaggio."
                  checked={form.think}
                  onChange={(acceso) => set('think', acceso)}
                />
              </Gruppo>
              <Gruppo>
                <Levetta
                  nome="Digest del mattino"
                  nota="Una rassegna di notizie pronta ogni giorno, con i siti scritti in Memoria. Fioca deve essere aperta: se il computer dorme, la prepara al risveglio, entro otto ore."
                  disabled={digestChiuso}
                  checked={Boolean(form.digestOra)}
                  onChange={(acceso) => set('digestOra', acceso ? '07:30' : '')}
                />
                {form.digestOra && (
                  <Riga nome="A che ora">
                    <input
                      type="time"
                      value={form.digestOra}
                      disabled={digestChiuso}
                      aria-label="Ora del digest"
                      onChange={(event) => event.target.value && set('digestOra', event.target.value)}
                      className="field w-32"
                    />
                  </Riga>
                )}
                {digestChiuso && (
                  <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">Si cambia dal computer, o da qui con il codice d’accesso acceso.</p>
                )}
              </Gruppo>
              {onControlla && (
                <Gruppo>
                  <button type="button" onClick={onControlla} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/5">
                    <span>
                      Controlla che sia tutto a posto
                      <span className="block text-xs leading-5 text-white/45">Ollama, modello, ricerca web e telefono, uno per uno.</span>
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-white/45" aria-hidden="true" />
                  </button>
                </Gruppo>
              )}
            </Pannello>

            <Pannello id="modello" scelta={scheda}>
              {sulMac ? (
                <Gruppo>
                  <Riga nome="Server del modello" nota="Se non sai cosa scegliere, lascia Ollama. Formato OpenAI: LM Studio, llama.cpp, vLLM.">
                    <Scelta
                      label="Server del modello"
                      value={form.provider || 'ollama'}
                      onChange={(id) => set('provider', id === 'openai' ? 'openai' : 'ollama')}
                      voci={[
                        ['ollama', 'Ollama'],
                        ['openai', 'Formato OpenAI']
                      ]}
                    />
                  </Riga>
                  {form.provider === 'openai' ? (
                    <>
                      <Campo label="Indirizzo del server" hint="Per LM Studio di solito è http://127.0.0.1:1234/v1.">
                        <input
                          value={form.openaiBaseUrl || ''}
                          onChange={(event) => set('openaiBaseUrl', event.target.value)}
                          className="field"
                          spellCheck={false}
                          placeholder="http://127.0.0.1:1234/v1"
                        />
                      </Campo>
                      <Campo label="Chiave API" hint="Serve solo ai servizi online. Resta su questo computer, cifrata.">
                        <input
                          type="password"
                          value={form.apiKey || ''}
                          onChange={(event) => set('apiKey', event.target.value)}
                          className="field"
                          spellCheck={false}
                          autoComplete="off"
                          placeholder="Vuota se il server è su questo computer"
                        />
                      </Campo>
                      {esceDalComputer(form.openaiBaseUrl) && (
                        <p className="px-4 py-3 text-xs leading-5 text-amber-100/80">
                          Questo indirizzo non è il tuo computer: le chat escono da qui.
                        </p>
                      )}
                    </>
                  ) : (
                    <Campo label="Indirizzo di Ollama" hint="Lascialo com’è se Ollama è su questo computer.">
                      <input
                        value={form.ollamaUrl}
                        onChange={(event) => set('ollamaUrl', event.target.value)}
                        className="field"
                        spellCheck={false}
                      />
                    </Campo>
                  )}
                </Gruppo>
              ) : (
                <p className="px-1 text-xs leading-5 text-white/55">Indirizzo del modello, chiave e Python si cambiano solo sul computer.</p>
              )}
              <Gruppo>
                <Campo
                  label="Modello delle chat nuove"
                  hint="Il nome scritto come in Ollama. Con 8 GB di memoria: gemma4:e2b-it-qat. Con 16 GB: gemma4:12b-it-qat. Con 24 GB o più: gemma4:26b-a4b-it-qat."
                >
                  <input value={form.defaultModel} onChange={(event) => set('defaultModel', event.target.value)} className="field" spellCheck={false} />
                </Campo>
                <Riga
                  nome="Memoria della chat (token)"
                  nota={
                    form.provider === 'openai'
                      ? 'Con un server in formato OpenAI il limite lo decide il server: questo valore non viene inviato.'
                      : 'Quanto testo il modello tiene a mente. 8192 con 8 GB di memoria, 16384 da 16 GB in su. Se non carica, abbassala.'
                  }
                >
                  <input
                    type="number"
                    min={1024}
                    max={131072}
                    aria-label="Memoria della chat (token)"
                    value={form.numCtx}
                    onChange={(event) => set('numCtx', Number(event.target.value))}
                    className="field w-28"
                  />
                </Riga>
                <Riga nome="Fantasia" nota="Da 0 (preciso e ripetibile) a 2 (molto libero). 0,4 va bene quasi sempre.">
                  <input
                    type="number"
                    min={0}
                    max={2}
                    step={0.1}
                    aria-label="Fantasia"
                    value={form.temperature}
                    onChange={(event) => set('temperature', Number(event.target.value))}
                    className="field w-20"
                  />
                </Riga>
              </Gruppo>
              <Gruppo>
                <Riga nome="Risultati per ricerca web" nota="Da 1 a 8. Con più risultati la risposta è più documentata, ma più lenta.">
                  <input
                    type="number"
                    min={1}
                    max={8}
                    aria-label="Risultati per ricerca web"
                    value={form.maxResults}
                    onChange={(event) => set('maxResults', Number(event.target.value))}
                    className="field w-20"
                  />
                </Riga>
                {sulMac && (
                  <div className="px-4 py-3">
                    <span className="block">Python per la ricerca web</span>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={form.pythonPath}
                        aria-label="Python per la ricerca web"
                        onChange={(event) => {
                          setPythonMsg('')
                          set('pythonPath', event.target.value)
                        }}
                        className="field min-w-0"
                        spellCheck={false}
                      />
                      <button
                        type="button"
                        className="shrink-0 rounded-xl border border-white/15 px-3 hover:bg-white/10"
                        onClick={() => {
                          void window.lume.pickPython().then((path) => {
                            if (path) {
                              setPythonMsg('')
                              set('pythonPath', path)
                            }
                          })
                        }}
                      >
                        Sfoglia
                      </button>
                    </div>
                    {pythonMsg && <p className="mt-1 text-xs text-red-300">{pythonMsg}</p>}
                    <p className="mt-1 text-xs leading-5 text-white/45">
                      Serve solo per cercare in rete. Come si prepara, passo per passo, è nella guida di Fioca.
                    </p>
                  </div>
                )}
              </Gruppo>
            </Pannello>

            <Pannello id="memoria" scelta={scheda}>
              <p className="px-1 text-xs leading-5 text-white/45">
                Per le chat fuori dai progetti. I progetti, con le loro istruzioni, si creano dalla barra a sinistra.
              </p>
              {attivo && (
                <>
                  <Gruppo>
                    <Campo label="Cose da ricordare" conta={`${attivo.nota.length} / 20000`}>
                      <textarea
                        value={attivo.nota}
                        onChange={(event) => scriviQuaderno({ nota: event.target.value })}
                        rows={6}
                        maxLength={20000}
                        placeholder="Per esempio: abito a Torino, ho due figli, lavoro in cucina."
                        className="field min-h-28 resize-y"
                      />
                    </Campo>
                    <Campo label="Come rispondere" conta={`${(attivo.consegna || '').length} / 8000`}>
                      <textarea
                        value={attivo.consegna || ''}
                        onChange={(event) => scriviQuaderno({ consegna: event.target.value })}
                        rows={3}
                        maxLength={8000}
                        placeholder="Per esempio: breve, in italiano, senza preamboli."
                        className="field min-h-20 resize-y"
                      />
                    </Campo>
                    <Campo label="Siti da leggere per il digest" conta={`${(attivo.fonti || '').length} / 2000`}>
                      <textarea
                        value={attivo.fonti || ''}
                        onChange={(event) => scriviQuaderno({ fonti: event.target.value })}
                        rows={3}
                        maxLength={2000}
                        placeholder="Un sito o un feed per riga. Il digest li legge prima di cercare il resto."
                        className="field min-h-20 resize-y"
                      />
                    </Campo>
                  </Gruppo>
                  <div className="px-1">
                    <button
                      type="button"
                      onClick={() => {
                        setFileMsg('')
                        void window.lume.apriQuaderno(attivo.id).then((risultato) => {
                          if (!risultato.ok) setFileMsg(risultato.errore || 'Il file non si apre.')
                        })
                      }}
                      className="text-xs text-white/65 underline decoration-white/20 underline-offset-2 hover:text-white"
                    >
                      Apri la nota come file
                    </button>
                    <p className="mt-1 text-xs leading-5 text-white/45">
                      La nota è anche un file in Documenti › llm-locale › quaderni: se lo cambi lì, Fioca lo rilegge.
                    </p>
                    {fileMsg && <p className="text-xs text-red-300">{fileMsg}</p>}
                  </div>
                </>
              )}
            </Pannello>

            <Pannello id="telefono" scelta={scheda}>
              {erroreRete && <p className="px-1 text-xs leading-5 text-red-300">{erroreRete}</p>}
              <Gruppo>
                <Levetta nome="Solo questo computer" checked={Boolean(form.soloMac)} onChange={(acceso) => set('soloMac', acceso)} />
                <Levetta
                  nome="Codice per gli altri dispositivi"
                  checked={Boolean(form.richiediCodice)}
                  onChange={(acceso) => set('richiediCodice', acceso)}
                />
              </Gruppo>
              <div className="space-y-2 px-1">
                {form.soloMac ? (
                  <p className="text-xs leading-5 text-white/50">Telefono e altri computer non trovano Fioca finché questa voce è accesa.</p>
                ) : form.richiediCodice ? (
                  link ? (
                    <div className="space-y-1">
                      <input readOnly value={link} aria-label="Link di accesso" className="field" spellCheck={false} onFocus={(event) => event.target.select()} />
                      <button
                        type="button"
                        className="text-xs text-white/70 underline decoration-white/20 underline-offset-2"
                        onClick={() => {
                          void navigator.clipboard.writeText(link).then(
                            () => setCopiato(true),
                            () => setCopiato(false)
                          )
                        }}
                      >
                        {copiato ? 'Link copiato' : 'Copia link'}
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs leading-5 text-white/50">
                      {sulMac
                        ? initial.richiediCodice
                          ? 'Nessun indirizzo di rete trovato. Il computer deve essere collegato alla rete di casa.'
                          : 'Salva, poi riapri Impostazioni: qui compaiono il link e il QR per gli altri dispositivi.'
                        : 'Il link da copiare sta nelle Impostazioni sul computer.'}
                    </p>
                  )
                ) : (
                  <p className="text-xs leading-5 text-white/50">
                    Con tutte e due spente, chiunque sia sulla tua Wi-Fi può aprire Fioca e leggere le chat. Dal telefono:
                    lume.local:8787. Su una rete non tua, accendi una delle due.
                  </p>
                )}
                {/* Solo per quello che è già salvato: prima di «Salva» il QR porterebbe dove ancora non si entra. */}
                {!form.soloMac && !initial.soloMac && Boolean(form.richiediCodice) === Boolean(initial.richiediCodice) && (
                  <QRImpostazioni chi={initial.richiediCodice ? 'codice' : 'aperta'} rete={rete} />
                )}
              </div>
            </Pannello>

            <Pannello id="dati" scelta={scheda}>
              <Gruppo>
                <Riga
                  nome="Per quanti giorni tenere le chat"
                  nota={`All’avvio si cancellano quelle più vecchie e quelle vuote. 0 le tiene per sempre. Le chat fissate in cima (al massimo due) restano.${sulMac ? '' : ' Si cambia sul computer.'}`}
                >
                  <input
                    type="number"
                    min={0}
                    max={365}
                    aria-label="Per quanti giorni tenere le chat"
                    disabled={!sulMac}
                    value={form.retentionDays}
                    onChange={(event) => set('retentionDays', Number(event.target.value))}
                    className="field w-20"
                  />
                </Riga>
              </Gruppo>
              <Gruppo>
                <div className="px-4 py-3">
                  <span className="block">Copia dello storico</span>
                  <p className="mb-2 text-xs leading-5 text-white/45">
                    Salva chat e quaderni in un file, per tenerli al sicuro o portarli su un altro computer.
                    {sulMac ? '' : ' Per rimetterla serve il computer.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => void scaricaArchivio()} className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10">
                      Scarica una copia
                    </button>
                    {sulMac && (
                      <button type="button" onClick={() => importaFile.current?.click()} className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10">
                        Rimetti una copia
                      </button>
                    )}
                    <input
                      ref={importaFile}
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(event) => {
                        const scelto = event.target.files?.[0]
                        event.target.value = ''
                        if (scelto) void rimettiArchivio(scelto)
                      }}
                    />
                  </div>
                  {archivioOk && <p className="mt-1 text-xs text-white/55">{archivioOk}</p>}
                  {archivioErrore && <p className="mt-1 text-xs text-red-300">{archivioErrore}</p>}
                </div>
              </Gruppo>
            </Pannello>
            <Crediti />
          </div>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-white/10 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm text-white/70 hover:bg-white/10">
            Annulla
          </button>
          <button type="submit" className="tono rounded-full px-4 py-2 text-sm font-medium">
            Salva
          </button>
        </div>
      </form>
    </div>
  )
}

const PROGETTO = 'https://github.com/brunelloalessio-dev/local-llm-ui'
const CARTE: [string, string][] = [
  ['Licenza', `${PROGETTO}/blob/main/LICENSE`],
  ['Condizioni', `${PROGETTO}/blob/main/NOTICE`],
  ['Codice sorgente', PROGETTO]
]

/** Chi l'ha fatta, con licenza e garanzia: NOTICE chiede di tenerlo in vista anche a chi modifica Fioca. */
function Crediti() {
  return (
    <div className="mt-5 border-t border-white/10 pt-3 text-center text-xs leading-5 text-white/45">
      <p className="text-white/60">Fioca · creata da Alessio Brunello</p>
      <p>© 2026 · Software libero (AGPL-3.0), senza garanzia: puoi ridistribuirla alle condizioni della licenza.</p>
      <p className="flex flex-wrap justify-center gap-x-3">
        {CARTE.map(([nome, url]) => (
          <button
            key={nome}
            type="button"
            onClick={() => void window.lume.openExternal(url)}
            className="underline decoration-white/20 underline-offset-2 hover:text-white/80"
          >
            {nome}
          </button>
        ))}
      </p>
    </div>
  )
}

/** Cosa dire se una copia non è tornata tutta. Vuoto se c'è tutto. */
function chatNonTornate(scartate: number, scadute: number, giorni: number): string {
  const righe: string[] = []
  if (scadute) {
    righe.push(
      `Chat più vecchie di ${giorni} giorni, non tornate: ${scadute}. Per tenerle, metti 0 in «Per quanti giorni tenere le chat», salva e rimetti la copia.`
    )
  }
  if (scartate) righe.push(`Chat che non si leggono, non tornate: ${scartate}.`)
  return righe.join('\n\n')
}

function esceDalComputer(url: string): boolean {
  const pulito = (url || '').trim()
  if (!pulito) return false
  try {
    const host = new URL(pulito).hostname
    return host !== '127.0.0.1' && host !== 'localhost' && host !== '::1'
  } catch {
    return true
  }
}

function Pannello({ id, scelta, children }: { id: Scheda; scelta: Scheda; children: ReactNode }) {
  // Le schede chiuse restano nella pagina: «Salva» controlla anche i loro campi.
  return (
    <section data-scheda={id} className={id === scelta ? 'space-y-3' : 'hidden'}>
      {children}
    </section>
  )
}

function Gruppo({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">{children}</div>
}

/** Nome a sinistra, un controllo piccolo a destra. */
function Riga({ nome, nota, children }: { nome: string; nota?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <span className="block">{nome}</span>
        {nota && <p className="text-xs leading-5 text-white/45">{nota}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Levetta({
  nome,
  nota,
  checked,
  disabled,
  onChange
}: {
  nome: string
  nota?: string
  checked: boolean
  disabled?: boolean
  onChange: (acceso: boolean) => void
}) {
  return (
    <label className="block cursor-pointer">
      <Riga nome={nome} nota={nota}>
        <input
          type="checkbox"
          role="switch"
          className="levetta"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
      </Riga>
    </label>
  )
}

/** Per i campi larghi: nome sopra, spiegazione sotto. */
function Campo({ label, hint, conta, children }: { label: string; hint?: string; conta?: string; children: ReactNode }) {
  return (
    <div className="px-4 py-3">
      <label className="block">
        <span className="mb-2 flex items-baseline justify-between gap-3">
          {label}
          {conta && <span className="text-[11px] text-white/35">{conta}</span>}
        </span>
        {children}
      </label>
      {hint && <p className="mt-1 text-xs leading-5 text-white/45">{hint}</p>}
    </div>
  )
}
