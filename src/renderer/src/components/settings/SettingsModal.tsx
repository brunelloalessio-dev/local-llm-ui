import { useState, type Dispatch, type SetStateAction } from 'react'
import { baseNotebook } from '../../../../shared/notebooks'
import type { Notebook, Settings } from '../../../../shared/types'
import { useReadyFrame } from '../../app/appFrame'
import { SettingsFormContext, useSettingsHost } from './settingsState'
import { SettingsFrameContext } from './settingsFrame'
import { SettingsPanel } from './SettingsPanel'
import type { SettingsTab } from './tabs'

/**
 * Changes one setting in the form, without saving it.
 *
 * @param setForm - replaces the form
 * @param key - name of the setting
 * @param value - new value
 * @returns nothing
 */
function setSetting<K extends keyof Settings>(
  setForm: Dispatch<SetStateAction<Settings>>,
  key: K,
  value: Settings[K]
): void {
  setForm((current) => ({ ...current, [key]: value }))
}

/**
 * Applies a change to the base notebook in the form.
 *
 * @param setForm - replaces the form
 * @param patch - notebook fields to replace
 * @returns nothing
 * @example editBaseNotebook(setForm, { nota: 'Rispondi breve.' })
 */
function editBaseNotebook(setForm: Dispatch<SetStateAction<Settings>>, patch: Partial<Notebook>): void {
  setForm((current) => {
    const id = baseNotebook(current.quaderni).id
    const notebooks = current.quaderni.map((item) => (item.id === id ? { ...item, ...patch } : item))
    return { ...current, quaderni: notebooks, quadernoId: id, nota: baseNotebook(notebooks).nota }
  })
}

/**
 * The Settings sheet. It edits a copy of the settings and hands them over only on save.
 * On a phone it can be dragged down to close it.
 *
 * With no props: what is saved and what to do with it come from `useSettingsHost`.
 *
 * @returns the sheet
 */
export function SettingsModal() {
  const { saved: initial, onSave, onSaveNow } = useSettingsHost()
  const tidyOnOpen = useReadyFrame().overlays.tidyOnOpen
  const [form, setForm] = useState(initial)
  const [tab, setTab] = useState<SettingsTab>(tidyOnOpen ? 'memoria' : 'generali')
  const [digestAtOpen] = useState(initial.digestOra)
  const [pythonMsg, setPythonMsg] = useState('')
  const [query, setQuery] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)
  // Text typed and not saved yet: switches save at once, so only these make closing ask first.
  const [unsaved, setUnsaved] = useState(false)
  /** Changes one setting in the form. */
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setUnsaved(true)
    setSetting(setForm, key, value)
  }
  /** Changes one setting and saves it at once, for a switch. */
  const toggle = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    const before = form[key]
    setSetting(setForm, key, value)
    setSaveFailed(false)
    onSaveNow({ [key]: value }).catch(() => {
      // The disk keeps the old value, so the switch goes back to it and the footer says why.
      // Only if the switch was not changed again meanwhile.
      setForm((current) => (current[key] === value ? { ...current, [key]: before } : current))
      setSaveFailed(true)
    })
  }
  /** Changes the notebook being edited in the form. */
  const editNotebook = (patch: Partial<Notebook>) => {
    setUnsaved(true)
    editBaseNotebook(setForm, patch)
  }
  return (
    <SettingsFormContext.Provider value={{ form, set, toggle, editNotebook }}>
      <SettingsFrameContext.Provider
        value={{ tab, setTab, pythonMsg, setPythonMsg, query, setQuery, digestAtOpen, onSave, saveFailed, unsaved }}
      >
        <SettingsPanel />
      </SettingsFrameContext.Provider>
    </SettingsFormContext.Provider>
  )
}
