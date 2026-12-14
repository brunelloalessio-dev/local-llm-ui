import { useEffect, useState } from 'react'
import type { PiperState } from '../../../../shared/voiceApi'
import { useLanguage } from '../../language'
import { SettingRow } from './SettingRow'

/**
 * The row of Piper, the more natural voice for «Read aloud»: a button that downloads it, and once it is
 * there a line that says so with a button that removes it. Only in the computer's window. No props.
 *
 * @returns the row, or nothing where Piper cannot be installed
 */
export function VoiceRow() {
  const t = useLanguage().testi.voice
  const voice = window.lume.voce
  const [state, setState] = useState<PiperState | null>(null)
  useEffect(() => {
    void voice?.stato().then(setState)
  }, [voice])
  if (!voice || !state) return null

  /**
   * Runs one action and shows the state after it.
   *
   * @param action install or remove
   */
  async function act(action: 'installa' | 'togli') {
    if (!voice) return
    if (action === 'installa') setState((current) => current && { ...current, installing: true, error: undefined })
    setState(await voice[action]())
  }

  const note = state.installing ? t.installing : state.installed ? t.ready : t.note
  return (
    <>
      <SettingRow name={t.name} note={note}>
        {state.installed ? (
          <button type="button" onClick={() => void act('togli')} className="btn btn-outline">
            {t.remove}
          </button>
        ) : (
          <button
            type="button"
            disabled={state.installing}
            onClick={() => void act('installa')}
            className="btn btn-outline disabled:opacity-50"
          >
            {t.install}
          </button>
        )}
      </SettingRow>
      {state.error && <p className="-mt-2 px-4 pb-3 text-xs text-red-300">{state.error}</p>}
    </>
  )
}
