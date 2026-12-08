import { useEffect, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import {
  dayName,
  readyToShow,
  nextRunLabel,
  repeatLabel,
  readyLine,
  WEEK_ORDER,
  lastRunLabel,
  type Automation,
  type ReadyAutomation
} from '../../../../shared/automations'
import { projectsOf } from '../../../../shared/notebooks'
import { MODES, type AutomationResult, type Mode, type PersistedState, type Notebook } from '../../../../shared/types'
import { newId } from '../../newId'
import { Sheet } from '../common/Sheet'
import { Select } from '../common/Select'
import { AutomationRow } from './AutomationRow'

/** The automation as it is being written in the sheet. */
type Draft = Pick<
  Automation,
  'id' | 'nome' | 'richiesta' | 'ora' | 'giorni' | 'quadernoId' | 'webSearch' | 'mode' | 'attiva'
>

/**
 * A blank draft: every day at 12:30, with web search.
 *
 * @returns the draft, with a new id
 */
const newDraft = (): Draft => ({
  id: newId(),
  nome: '',
  richiesta: '',
  ora: '12:30',
  giorni: [0, 1, 2, 3, 4, 5, 6],
  quadernoId: '',
  webSearch: true,
  mode: 'chat',
  attiva: true
})

/**
 * Takes from a saved automation only what is written in the sheet.
 *
 * The computer keeps dal and esito on its own side.
 *
 * @returns the draft
 */
const draftOf = ({ id, nome, richiesta, ora, giorni, quadernoId, webSearch, mode, attiva }: Automation): Draft => ({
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

/**
 * The sheet of the requests that start on their own: one candle each, lit or unlit.
 * It shows the list or, once one is opened, its form.
 *
 * @param props.automations saved automations
 * @param props.notebooks notebooks, to offer the projects
 * @param props.readOnly true when they cannot be changed from this device
 * @param props.busy true while an answer is being written
 * @param props.onState receives the new state after each operation
 * @param props.onOpenChat opens the chat of a test run
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function AutomationsSheet({
  automations,
  notebooks,
  readOnly,
  busy,
  onState,
  onOpenChat,
  onClose
}: {
  automations: Automation[]
  notebooks: Notebook[]
  /** From a phone without the code you can look and try, but not change. */
  readOnly: boolean
  busy: boolean
  onState: (state: PersistedState) => void
  /** Opens the chat where the test run is writing. */
  onOpenChat: (chatId: string, state: PersistedState) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [errorText, setErrorText] = useState('')
  const [, setMinute] = useState(0)

  // Today and tomorrow change with the time, also while the sheet is open.
  useEffect(() => {
    const timer = window.setInterval(() => setMinute((n) => n + 1), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  /**
   * Runs an operation on the computer, keeps the new state and shows what went wrong.
   *
   * @param operation call to make
   * @returns the result if it went well, otherwise null
   */
  async function ask(operation: () => Promise<AutomationResult>): Promise<AutomationResult | null> {
    setErrorText('')
    try {
      const result = await operation()
      onState(result.state)
      if (result.ok) return result
      setErrorText(result.errore || 'Non è riuscito.')
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : 'Non raggiungo il computer.')
    }
    return null
  }

  /**
   * Opens a draft in the form, or goes back to the list, clearing the error.
   *
   * @param next draft to edit; null for the list
   */
  function show(next: Draft | null) {
    setErrorText('')
    setDraft(next)
  }

  /** Lights or puts out an automation, saving it. @param automazione the one tapped */
  const toggleCandle = (automation: ReadyAutomation) =>
    void ask(() => window.lume.salvaAutomazione({ ...automation, attiva: !automation.attiva }))

  if (!draft) {
    const now = new Date()
    // Whoever can only look could not switch them on.
    const presets = readOnly ? [] : readyToShow(automations)
    return (
      <Sheet title="Automazioni" subtitle="Partono con il computer acceso e Fioca aperta." onClose={onClose}>
        <div className="space-y-2 text-sm">
          {!automations.length && <p className="py-3 text-white/55">Nessuna automazione, per ora.</p>}
          <ul className="space-y-2">
            {/* A single list: so a ready-made one, once switched on, stays the same row. */}
            {[
              ...automations.map((automation) => (
                <AutomationRow
                  key={automation.id}
                  automation={automation}
                  caption={
                    automation.attiva
                      ? `${nextRunLabel(automation, now)} · ${repeatLabel(automation.giorni).toLocaleLowerCase('it')}`
                      : 'Spenta'
                  }
                  readOnly={readOnly}
                  onToggle={() => toggleCandle(automation)}
                  onOpen={() => show(draftOf(automation))}
                />
              )),
              ...presets.map((preset) => (
                <AutomationRow
                  key={preset.id}
                  ready
                  automation={preset}
                  caption={readyLine(preset)}
                  readOnly={readOnly}
                  onToggle={() => toggleCandle(preset)}
                  // Saved from the sheet it starts switched on, like every new automation.
                  onOpen={() => show({ ...preset, attiva: true })}
                />
              ))
            ]}
          </ul>
          {errorText && <p className="text-xs leading-5 text-red-300">{errorText}</p>}
          {readOnly ? (
            <p className="pt-1 text-xs leading-5 text-white/50">
              Per cambiarle da qui, accendi il codice d’accesso nelle Impostazioni del computer.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => show(newDraft())}
              className="tono press w-full rounded-full py-2.5 font-medium"
            >
              Accendine una nuova
            </button>
          )}
        </div>
      </Sheet>
    )
  }

  const saved = automations.find((automation) => automation.id === draft.id)
  const changed =
    !saved || (Object.keys(draft) as (keyof Draft)[]).some((field) => String(draft[field]) !== String(saved[field]))
  const projects = projectsOf(notebooks)
  /**
   * Changes one field of the draft. The warning was about how it was before, so it goes away.
   *
   * @param campo field name
   * @param valore new value
   */
  const update = <C extends keyof Draft>(field: C, value: Draft[C]) => {
    setErrorText('')
    setDraft({ ...draft, [field]: value })
  }
  const complete = draft.nome.trim() && draft.richiesta.trim() && draft.ora && draft.giorni.length

  /**
   * Saves the draft, unless something required is missing.
   *
   * @returns whether it was saved
   */
  async function save(): Promise<boolean> {
    if (!complete) {
      setErrorText('Servono un nome, la richiesta, l’ora e almeno un giorno.')
      return false
    }
    return Boolean(await ask(() => window.lume.salvaAutomazione(draft!)))
  }

  /** Runs the automation now and opens its chat. */
  async function tryNow() {
    // Try what is on screen: save first, if something changed.
    if (!readOnly && changed && !(await save())) return
    const result = await ask(() => window.lume.provaAutomazione(draft!.id))
    if (result?.chatId) onOpenChat(result.chatId, result.state)
  }

  return (
    <Sheet title={saved ? saved.nome : 'Nuova automazione'} onClose={onClose}>
      <form
        noValidate
        className="space-y-3 text-sm"
        onSubmit={(event) => {
          event.preventDefault()
          void save().then((ok) => ok && show(null))
        }}
      >
        <button
          type="button"
          onClick={() => show(null)}
          className="-ml-1 flex items-center gap-1 text-white/60 hover:text-white"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          Tutte
        </button>
        <fieldset disabled={readOnly} className="space-y-3 disabled:opacity-60">
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">Nome</span>
            <input
              value={draft.nome}
              maxLength={40}
              placeholder="Per esempio: Notizie a pranzo"
              onChange={(event) => update('nome', event.target.value)}
              className="field"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">Cosa deve chiedere</span>
            <textarea
              value={draft.richiesta}
              maxLength={4000}
              rows={4}
              placeholder="Per esempio: dimmi le notizie di oggi in poche righe."
              onChange={(event) => update('richiesta', event.target.value)}
              className="field resize-y"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">A che ora</span>
            <input
              type="time"
              value={draft.ora}
              onChange={(event) => update('ora', event.target.value)}
              className="field w-32"
            />
          </label>
          <div>
            <span className="mb-1 block text-xs text-white/50">In quali giorni</span>
            <div className="flex gap-1.5">
              {WEEK_ORDER.map((day) => {
                const chosen = draft.giorni.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={chosen}
                    aria-label={dayName(day)}
                    title={dayName(day)}
                    onClick={() =>
                      update(
                        'giorni',
                        // In order, as the computer saves them: so the comparison with the saved one holds.
                        [0, 1, 2, 3, 4, 5, 6].filter((other) =>
                          other === day ? !chosen : draft.giorni.includes(other)
                        )
                      )
                    }
                    className={`h-9 w-9 rounded-full text-xs uppercase ${chosen ? 'tono font-semibold' : 'bg-white/[0.07] text-white/55'}`}
                  >
                    {dayName(day).charAt(0)}
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <span className="mb-1 block text-xs text-white/50">Tipo di risposta</span>
            <Select
              wide
              label="Tipo di risposta"
              value={draft.mode}
              onChange={(id) => update('mode', id as Mode)}
              options={MODES.map((option): [string, string] => [option.id, option.label])}
            />
          </div>
          {projects.length > 0 && (
            <div>
              <span className="mb-1 block text-xs text-white/50">Progetto</span>
              <Select
                wide
                label="Progetto"
                value={projects.some((project) => project.id === draft.quadernoId) ? draft.quadernoId : ''}
                onChange={(id) => update('quadernoId', id)}
                options={[['', 'Nessuno'], ...projects.map((project): [string, string] => [project.id, project.nome])]}
              />
            </div>
          )}
          <label className="flex items-center gap-2 text-white/80">
            <input
              type="checkbox"
              checked={draft.webSearch}
              onChange={(event) => update('webSearch', event.target.checked)}
            />
            Cerca in rete
          </label>
        </fieldset>
        {errorText && <p className="text-xs leading-5 text-red-300">{errorText}</p>}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!readOnly && (
            <button type="submit" className="tono press rounded-full px-5 py-2 font-medium">
              Salva
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            title={busy ? 'Aspetta che finisca la risposta.' : undefined}
            onClick={() => void tryNow()}
            className="press rounded-full border border-white/20 px-4 py-2 hover:bg-white/10 disabled:opacity-40"
          >
            {!readOnly && changed ? 'Salva e prova' : 'Prova ora'}
          </button>
          {!readOnly && saved && (
            <button
              type="button"
              onClick={() => {
                if (!window.confirm(`Eliminare «${saved.nome}»? Le chat già preparate restano.`)) return
                void ask(() => window.lume.eliminaAutomazione(saved.id)).then((result) => result && show(null))
              }}
              className="ml-auto rounded-full px-3 py-2 text-red-300 hover:bg-white/10"
            >
              Elimina
            </button>
          )}
        </div>
        {saved && <p className="text-xs text-white/45">{lastRunLabel(saved, new Date())}</p>}
      </form>
    </Sheet>
  )
}
