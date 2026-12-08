import { useEffect, useRef, useState } from 'react'
import { linguaDa, TESTI } from '../../../../shared/lingue/index'
import { isPythonName } from '../../../../shared/python'
import { baseNotebook } from '../../../../shared/notebooks'
import type { PersistedState, Notebook, RemoteInfo, Settings } from '../../../../shared/types'
import { LanguageContext } from '../../language'
import { Credits } from './Credits'
import { DataTab } from './DataTab'
import { GeneralTab } from './GeneralTab'
import { MemoryTab } from './MemoryTab'
import { ModelTab } from './ModelTab'
import { PhoneTab } from './PhoneTab'
import { TABS, type SettingsTab } from './tabs'

/**
 * The Settings sheet. It edits a copy of the settings and hands them over only on save.
 * On a phone it can be dragged down to close it.
 *
 * @param props.initial settings as saved
 * @param props.onClose closes the sheet without saving
 * @param props.onSave receives the settings to save
 * @param props.onImported called with the new state after a copy is restored
 * @param props.onCheckSetup opens the checklist; only on the computer
 * @returns the sheet over a dark backdrop
 */
export function SettingsModal({
  initial,
  onClose,
  onSave,
  onImported,
  onCheckSetup
}: {
  initial: Settings
  onClose: () => void
  onSave: (settings: Partial<Settings>) => void
  onImported: (state: PersistedState) => void
  /** Only on the computer: opens the checklist. */
  onCheckSetup?: () => void
}) {
  const [form, setForm] = useState(initial)
  const [tab, setTab] = useState<SettingsTab>('generali')
  const body = useRef<HTMLDivElement>(null)
  const [digestAtOpen] = useState(initial.digestOra)
  const [pythonMsg, setPythonMsg] = useState('')
  const [link, setLink] = useState('')
  const [network, setNetwork] = useState<RemoteInfo | null>(null)
  const [networkError, setNetworkError] = useState('')
  const onServer = window.lume.kind !== 'remote'
  // The digest is an automation: from another device it changes only when the code is on.
  const digestLocked = !onServer && !initial.richiediCodice
  const [pull, setPull] = useState(0)
  const [dragging, setDragging] = useState(false)
  const panel = useRef<HTMLFormElement>(null)
  // Kept in a ref so the touch listeners, added once, always call the latest onClose.
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!onServer || !window.lume.remoteInfo) return
    void window.lume.remoteInfo().then((info) => {
      setNetwork(info)
      setLink(initial.richiediCodice ? info.lanLink || '' : '')
      setNetworkError(info.errore || '')
    })
  }, [onServer, initial.richiediCodice])

  // Native listeners: touchmove must not be passive, to stop the page from scrolling while dragging.
  useEffect(() => {
    const handle = panel.current?.querySelector('.sheet-handle')
    if (!handle) return
    let startY = 0
    let active = false
    let last = 0
    /** Remembers where the finger touched the handle. @param event touchstart event */
    const down = (event: Event) => {
      const touch = (event as TouchEvent).touches[0]
      if (!touch) return
      startY = touch.clientY
      active = true
      last = 0
    }
    /** Moves the sheet down with the finger, never up. @param event touchmove event */
    const move = (event: Event) => {
      if (!active) return
      const touch = (event as TouchEvent).touches[0]
      if (!touch) return
      const dy = Math.max(0, touch.clientY - startY)
      if (dy > 4) event.preventDefault()
      last = dy
      setPull(dy)
      setDragging(true)
    }
    /** Closes the sheet if it was dragged far enough, otherwise puts it back. */
    const up = () => {
      if (!active) return
      active = false
      setDragging(false)
      if (last > 90) closeRef.current()
      else setPull(0)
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
    body.current?.scrollTo(0, 0)
  }, [tab])

  /**
   * Changes one setting in the form, without saving it.
   *
   * @param key name of the setting
   * @param value new value
   */
  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const notebook = baseNotebook(form.quaderni)
  // From the choice in the sheet, not the saved one: the new language shows right away.
  const language = linguaDa(form.lingua, navigator.language)
  const all = TESTI[language]
  const t = all.impostazioni

  /**
   * Applies a change to the base notebook in the form.
   *
   * @param patch notebook fields to replace
   * @example editNotebook({ nota: 'Rispondi breve.' })
   */
  function editNotebook(patch: Partial<Notebook>) {
    setForm((current) => {
      const id = baseNotebook(current.quaderni).id
      const notebooks = current.quaderni.map((item) => (item.id === id ? { ...item, ...patch } : item))
      return { ...current, quaderni: notebooks, quadernoId: id, nota: baseNotebook(notebooks).nota }
    })
  }

  return (
    <LanguageContext.Provider value={language}>
      <div
        lang={language}
        className="sheet-shade fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-3 sm:items-center sm:p-6"
        onMouseDown={onClose}
      >
        <form
          ref={panel}
          className={`sheet-panel app-no-drag flex h-[min(640px,92dvh)] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#141414] shadow-2xl sm:rounded-2xl ${dragging ? 'is-dragging' : ''}`}
          style={pull > 0 ? { transform: `translateY(${pull}px)` } : undefined}
          onMouseDown={(event) => event.stopPropagation()}
          onInvalidCapture={(event) => {
            // ! A wrong field in a closed tab would block saving without saying anything: open that tab.
            const input = event.target as HTMLInputElement
            const owner = input.closest<HTMLElement>('[data-scheda]')?.dataset.scheda as SettingsTab | undefined
            if (!owner || owner === tab) return
            setTab(owner)
            requestAnimationFrame(() => input.reportValidity())
          }}
          onSubmit={(event) => {
            event.preventDefault()
            const pythonPath = (form.pythonPath || '').trim()
            if (onServer && pythonPath && !isPythonName(pythonPath)) {
              setPythonMsg(t.modello.pythonNome)
              setTab('modello')
              return
            }
            setPythonMsg('')
            // The digest is sent only if touched: another device may have changed it meanwhile.
            const { digestOra, ...rest } = form
            onSave({
              ...rest,
              ...(digestOra === digestAtOpen ? {} : { digestOra }),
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
              quadernoId: notebook.id,
              nota: (notebook?.nota || '').trim()
            })
          }}
        >
          <div className="sheet-handle mx-auto h-6 w-full shrink-0 sm:hidden" aria-hidden="true">
            <span className="mx-auto mt-2 block h-1 w-10 rounded-full bg-white/25" />
          </div>
          <div className="flex shrink-0 items-center justify-between px-5 pb-3 sm:pt-4">
            <h2 className="text-lg font-semibold">{t.titolo}</h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-2 py-1 text-sm text-white/60 hover:bg-white/10"
              aria-label={t.chiudi}
            >
              {t.chiudi}
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 sm:flex-row">
            <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 p-2 sm:w-44 sm:flex-col sm:border-b-0 sm:border-r sm:p-3">
              {TABS.map(([id, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={tab === id ? 'page' : undefined}
                  className={`flex flex-auto shrink-0 items-center justify-center gap-2 rounded-lg px-1.5 py-2 text-[13px] sm:flex-none sm:justify-start sm:px-3 sm:text-sm ${tab === id ? 'bg-white/10 text-white' : 'text-white/55 hover:bg-white/5'}`}
                >
                  <Icon size={16} className="hidden sm:block" aria-hidden="true" />
                  {t.schede[id]}
                </button>
              ))}
            </nav>
            <div ref={body} className="min-w-0 flex-1 overflow-y-auto p-4 text-sm">
              <GeneralTab
                tab={tab}
                form={form}
                set={set}
                all={all}
                onServer={onServer}
                digestLocked={digestLocked}
                onCheckSetup={onCheckSetup}
              />

              <ModelTab
                tab={tab}
                form={form}
                set={set}
                t={t}
                onServer={onServer}
                pythonMsg={pythonMsg}
                setPythonMsg={setPythonMsg}
              />

              <MemoryTab tab={tab} notebook={notebook} editNotebook={editNotebook} t={t} />

              <PhoneTab
                tab={tab}
                initial={initial}
                form={form}
                set={set}
                t={t}
                onServer={onServer}
                link={link}
                network={network}
                networkError={networkError}
              />

              <DataTab tab={tab} form={form} set={set} t={t} onServer={onServer} onImported={onImported} />
              <Credits labels={t.crediti} />
            </div>
          </div>
          <div className="flex shrink-0 justify-end gap-2 border-t border-white/10 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-sm text-white/70 hover:bg-white/10"
            >
              {t.annulla}
            </button>
            <button type="submit" className="tono rounded-full px-4 py-2 text-sm font-medium">
              {t.salva}
            </button>
          </div>
        </form>
      </div>
    </LanguageContext.Provider>
  )
}
