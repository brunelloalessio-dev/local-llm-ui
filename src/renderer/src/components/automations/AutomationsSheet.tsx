import { useEffect, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import {
  readyToShow,
  WEEK_ORDER,
  lastRunLabel,
  shownName,
  shownRequest,
  type Automation,
  type AutomationTexts,
  type ReadyAutomation
} from '../../../../shared/automations'
import { projectsOf } from '../../../../shared/notebooks'
import { MODES, type AutomationResult, type Mode } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { newId } from '../../newId'
import { Sheet } from '../common/Sheet'
import { Select } from '../common/Select'
import { AutomationRow } from './AutomationRow'
import { useAutomations } from './automationsState'
import { ChoiceField } from './ChoiceField'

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
 * @param automation the one being opened
 * @param texts words of the screen
 * @returns the draft
 */
const draftOf = (automation: Automation, texts: AutomationTexts): Draft => {
  const { id, ora, giorni, quadernoId, webSearch, mode, attiva } = automation
  return {
    id,
    // The digest nobody has rewritten is shown, and saved, in the language of the screen.
    nome: shownName(automation, texts),
    richiesta: shownRequest(automation, texts),
    ora,
    giorni,
    quadernoId,
    webSearch,
    mode,
    attiva
  }
}

/**
 * The sheet of the requests that start on their own: one candle each, lit or unlit.
 * It shows the list or, once one is opened, its form. With no props: it reads `useAutomations`.
 *
 * @returns the sheet
 */
export function AutomationsSheet() {
  const { automations, notebooks, readOnly, busy, seed, onState, onOpenChat } = useAutomations()
  const { testi: all } = useLanguage()
  const texts = all.automations
  // A proposal from the chat opens straight in the form, as a new automation switched on.
  const [draft, setDraft] = useState<Draft | null>(() =>
    seed ? { ...newDraft(), ...seed, nome: seed.nome, attiva: true } : null
  )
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
      setErrorText(result.errore || texts.failed)
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : texts.unreachable)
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

  /** Lights or puts out an automation, saving it. @param automation the one tapped */
  const toggleCandle = (automation: ReadyAutomation) =>
    void ask(() => window.lume.salvaAutomazione({ ...automation, attiva: !automation.attiva }))

  if (!draft) {
    // Whoever can only look could not switch them on.
    const presets = readOnly ? [] : readyToShow(automations, texts)
    return (
      <Sheet title={texts.title} subtitle={texts.subtitle}>
        <div className="space-y-2 text-sm">
          {!automations.length && <p className="py-3 text-white/55">{texts.none}</p>}
          <ul className="space-y-2">
            {/* A single list: so a ready-made one, once switched on, stays the same row. */}
            {[
              ...automations.map((automation) => (
                <AutomationRow
                  key={automation.id}
                  automation={automation}
                  onToggle={() => toggleCandle(automation)}
                  onOpen={() => show(draftOf(automation, texts))}
                />
              )),
              ...presets.map((preset) => (
                <AutomationRow
                  key={preset.id}
                  automation={preset}
                  onToggle={() => toggleCandle(preset)}
                  // Saved from the sheet it starts switched on, like every new automation.
                  onOpen={() => show({ ...preset, attiva: true })}
                />
              ))
            ]}
          </ul>
          {errorText && <p className="text-xs leading-5 text-red-300">{errorText}</p>}
          {readOnly ? (
            <p className="pt-1 text-xs leading-5 text-white/50">{texts.readOnlyNote}</p>
          ) : (
            <button
              type="button"
              onClick={() => show(newDraft())}
              className="tono press w-full rounded-full py-2.5 font-medium"
            >
              {texts.lightNew}
            </button>
          )}
        </div>
      </Sheet>
    )
  }

  const saved = automations.find((automation) => automation.id === draft.id)
  // Compared as the sheet shows it: the translated digest is not a change.
  const shown = saved && draftOf(saved, texts)
  const changed =
    !shown || (Object.keys(draft) as (keyof Draft)[]).some((field) => String(draft[field]) !== String(shown[field]))
  const projects = projectsOf(notebooks)
  /**
   * Changes one field of the draft. The warning was about how it was before, so it goes away.
   *
   * @param field field name
   * @param value new value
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
      setErrorText(texts.missing)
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
    <Sheet title={saved ? shownName(saved, texts) : texts.newTitle}>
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
          {texts.all}
        </button>
        <fieldset disabled={readOnly} className="space-y-3 disabled:opacity-60">
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">{texts.name}</span>
            <input
              value={draft.nome}
              maxLength={40}
              placeholder={texts.namePlaceholder}
              onChange={(event) => update('nome', event.target.value)}
              className="field"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">{texts.request}</span>
            <textarea
              value={draft.richiesta}
              maxLength={4000}
              rows={4}
              placeholder={texts.requestPlaceholder}
              onChange={(event) => update('richiesta', event.target.value)}
              className="field resize-y"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-white/50">{texts.time}</span>
            <input
              type="time"
              value={draft.ora}
              onChange={(event) => update('ora', event.target.value)}
              className="field w-32"
            />
          </label>
          <div>
            <span className="mb-1 block text-xs text-white/50">{texts.onDays}</span>
            <div className="flex gap-1.5">
              {WEEK_ORDER.map((day) => {
                const chosen = draft.giorni.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={chosen}
                    aria-label={texts.dayNames[day]}
                    title={texts.dayNames[day]}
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
                    {texts.dayNames[day].charAt(0)}
                  </button>
                )
              })}
            </div>
          </div>
          <ChoiceField label={texts.answerKind}>
            <Select
              value={draft.mode}
              onChange={(id) => update('mode', id as Mode)}
              options={MODES.map(({ id }): [string, string] => [id, all.casella.modi[id].nome])}
            />
          </ChoiceField>
          {projects.length > 0 && (
            <ChoiceField label={texts.project}>
              <Select
                value={projects.some((project) => project.id === draft.quadernoId) ? draft.quadernoId : ''}
                onChange={(id) => update('quadernoId', id)}
                options={[
                  ['', texts.noProject],
                  ...projects.map((project): [string, string] => [project.id, project.nome])
                ]}
              />
            </ChoiceField>
          )}
          <label className="flex items-center gap-2 text-white/80">
            <input
              type="checkbox"
              checked={draft.webSearch}
              onChange={(event) => update('webSearch', event.target.checked)}
            />
            {texts.web}
          </label>
        </fieldset>
        {errorText && <p className="text-xs leading-5 text-red-300">{errorText}</p>}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!readOnly && (
            <button type="submit" className="tono press rounded-full px-5 py-2 font-medium">
              {texts.save}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            title={busy ? texts.waitForReply : undefined}
            onClick={() => void tryNow()}
            className="press rounded-full border border-white/20 px-4 py-2 hover:bg-white/10 disabled:opacity-40"
          >
            {!readOnly && changed ? texts.saveAndTry : texts.tryNow}
          </button>
          {!readOnly && saved && (
            <button
              type="button"
              onClick={() => {
                if (!window.confirm(texts.confirmRemove(shownName(saved, texts)))) return
                void ask(() => window.lume.eliminaAutomazione(saved.id)).then((result) => result && show(null))
              }}
              className="ml-auto rounded-full px-3 py-2 text-red-300 hover:bg-white/10"
            >
              {texts.remove}
            </button>
          )}
        </div>
        {saved && <p className="text-xs text-white/45">{lastRunLabel(saved, new Date(), texts)}</p>}
      </form>
    </Sheet>
  )
}
