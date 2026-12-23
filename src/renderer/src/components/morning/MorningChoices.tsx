import { useState } from 'react'
import { ONLINE_QUERY_MAX } from '../../../../shared/limits'
import { useSheetActions, useSheetData } from '../../app/sheetState'
import { useLanguage } from '../../language'
import { Switch } from '../settings/Switch'
import { useMorningPage } from './morningContext'

/**
 * «Choose what to show»: the town of the weather and the news of the day, both off to begin with. No props.
 *
 * @returns the part at the bottom of the sheet
 */
export function MorningChoices() {
  const words = useLanguage().testi.morning
  const { settings } = useSheetData()
  const { mutate } = useSheetActions()
  const { again } = useMorningPage()
  const [place, setPlace] = useState(settings.morningPlace)

  /** Saves a choice, then reads the page again. */
  async function save(part: { morningPlace?: string; morningNews?: boolean }) {
    await mutate(() => window.lume.saveSettings(part), true)
    await again()
  }
  /** Saves the town when it has changed. */
  const savePlace = () => {
    if (place.trim() !== settings.morningPlace) void save({ morningPlace: place.trim() })
  }
  return (
    <details>
      <summary className="btn btn-ghost -ml-3.5 cursor-pointer">{words.choose}</summary>
      <div className="mt-2 space-y-3">
        <label className="flex flex-wrap items-center gap-2">
          {words.place}
          <input
            value={place}
            maxLength={ONLINE_QUERY_MAX}
            placeholder={words.placeHint}
            onChange={(event) => setPlace(event.target.value)}
            onBlur={savePlace}
            onKeyDown={(event) => event.key === 'Enter' && savePlace()}
            className="field min-w-0 flex-1"
          />
        </label>
        <label className="flex items-center justify-between gap-3">
          {words.newsOn}
          <Switch checked={settings.morningNews} onChange={(on) => void save({ morningNews: on })} />
        </label>
        <p className="text-xs text-white/70">{words.online}</p>
      </div>
    </details>
  )
}
