import { useEffect, useState } from 'react'
import type { WhisperState } from '../../../../shared/whisperInstall'
import { useLanguage } from '../../language'
import { SettingRow } from './SettingRow'

/**
 * The row of whisper.cpp, which turns voice notes and meetings into text on Windows: a button that downloads it, how
 * much arrived, and one that removes it. Only in the window of a Windows computer. No props.
 *
 * @returns the row, or nothing anywhere else
 */
export function WhisperRow() {
  const t = useLanguage().testi.whisper
  const whisper = window.lume.whisper
  const [state, setState] = useState<WhisperState | null>(null)
  const installing = state?.installing ?? false
  useEffect(() => {
    void whisper?.state().then(setState)
    // While it downloads, the computer is asked how far it is; opened again halfway, the row goes on from there.
    if (!installing) return
    const timer = window.setInterval(() => void whisper?.state().then(setState), 1000)
    return () => window.clearInterval(timer)
  }, [whisper, installing])
  if (!whisper || !state) return null
  const note = installing ? t.installing(Math.round(state.part * 100)) : state.installed ? t.ready : t.note
  return (
    <>
      <SettingRow name={t.name} note={note}>
        {/* Set up by hand, there is nothing the button may take away. */}
        {(!state.installed || state.removable) && (
          <button
            type="button"
            disabled={installing}
            onClick={() => {
              if (state.installed) return void whisper.remove().then(setState)
              setState({ ...state, installing: true, part: 0, error: undefined })
              void whisper.install().then(setState)
            }}
            className="btn btn-outline disabled:opacity-50"
          >
            {state.installed ? t.remove : t.install}
          </button>
        )}
      </SettingRow>
      {state.error && <p className="-mt-2 px-4 pb-3 text-xs text-red-300">{state.error}</p>}
    </>
  )
}
