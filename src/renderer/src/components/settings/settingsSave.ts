import type { FormEvent } from 'react'
import { linguaDa, TESTI } from '../../../../shared/lingue/index'
import { baseNotebook } from '../../../../shared/notebooks'
import { isPythonName } from '../../../../shared/python'
import type { Settings } from '../../../../shared/types'
import { isOnServer } from './settingsState'
import type { SettingsFrame } from './settingsFrame'
import type { SettingsTab } from './tabs'

/**
 * Opens the tab that holds a field the browser refused, so the error is visible.
 *
 * @param event - the invalid event
 * @param frame - the tab open now, how to open another, and the search
 * @returns nothing
 */
export function openInvalidTab(event: FormEvent, frame: SettingsFrame): void {
  // ! A wrong field in a closed tab would block saving without saying anything: open that tab.
  const input = event.target as HTMLInputElement
  const owner = input.closest<HTMLElement>('[data-scheda]')?.dataset.scheda as SettingsTab | undefined
  const searching = frame.query.trim() !== ''
  // While searching every tab is open, so «the open tab» says nothing: leave the search.
  if (!owner || (owner === frame.tab && !searching)) return
  frame.setQuery('')
  frame.setTab(owner)
  requestAnimationFrame(() => input.reportValidity())
}

/**
 * Checks the form and hands the settings over. The digest time is sent only if it changed.
 *
 * @param event - the submit event
 * @param form - the copy being edited
 * @param frame - the tab, the Python warning and the save
 * @returns nothing
 */
export function saveSettings(event: FormEvent, form: Settings, frame: SettingsFrame): void {
  event.preventDefault()
  const pythonPath = (form.pythonPath || '').trim()
  if (isOnServer() && pythonPath && !isPythonName(pythonPath)) {
    const language = linguaDa(form.lingua, navigator.language)
    frame.setPythonMsg(TESTI[language].impostazioni.modello.pythonNome)
    frame.setQuery('')
    frame.setTab('modello')
    return
  }
  frame.setPythonMsg('')
  const notebook = baseNotebook(form.quaderni)
  // The digest is sent only if touched: another device may have changed it meanwhile.
  const { digestOra, ...rest } = form
  frame.onSave({
    ...rest,
    ...(digestOra === frame.digestAtOpen ? {} : { digestOra }),
    ollamaUrl: (form.ollamaUrl || '').trim(),
    searxngUrl: (form.searxngUrl || '').trim(),
    openaiBaseUrl: (form.openaiBaseUrl || '').trim(),
    apiKey: (form.apiKey || '').trim(),
    extraHeaders: (form.extraHeaders || '').trim(),
    calendarUrl: (form.calendarUrl || '').trim(),
    telegramToken: (form.telegramToken || '').trim(),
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
}
